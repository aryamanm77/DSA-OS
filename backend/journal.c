#include "os.h"
#ifdef _WIN32
#include <windows.h>
#else
#include <sys/time.h>
#include <unistd.h>
#endif

// One localhost request at a time. The journal owns serialized, text-free
// diagram snapshots. It never owns Node, Frame, Bin or Job pointers.
#define HISTORY 64
#define BUDGET (12u * 1024 * 1024)
static char *logbook[HISTORY], session[64];
static int first, used, number, eventNo, revision;
static size_t bytes;
static Json *operation, *events;
static int allocated, released, visits, movements, searching, purging;

static double millis(void) {
#ifdef _WIN32
    FILETIME t;
    ULARGE_INTEGER v;
    GetSystemTimeAsFileTime(&t);
    v.LowPart = t.dwLowDateTime;
    v.HighPart = t.dwHighDateTime;
    return (double)(v.QuadPart - 116444736000000000ULL) / 10000.0;
#else
    struct timeval tv;
    gettimeofday(&tv, NULL);
    return tv.tv_sec * 1000.0 + tv.tv_usec / 1000.0;
#endif
}
static void removeOldest(void) {
    bytes -= strlen(logbook[first]);
    cJSON_free(logbook[first]);
    first = (first + 1) % HISTORY;
    used--;
}
void freeJournal(void) {
    while (used) removeOldest();
}
void memoryChange(int delta) {
    if (!operation) return;
    if (delta > 0) allocated++;
    else released++;
}
int traceLookup(void) { return searching; }
int tracePurge(void) { return purging; }
void markPurge(int value) { purging=value; }
void event(const char *kind, const char *action, const char *fn, int id, int ref) {
    if (!events) return;
    Json *e = obj();
    num(e, "seq", ++eventNo);
    num(e, "opId", number);
    char key[56];
    snprintf(key, sizeof key, "%d.%d", number, eventNo);
    putstr(e, "eventId", key);
    num(e, "at", millis());
    putstr(e, "kind", kind);
    putstr(e, "action", action);
    putstr(e, "fn", fn);
    num(e, "id", id);
    num(e, "ref", ref);
    if (eq(action, "compare") || eq(action, "match") || eq(action, "visit"))
        visits++;
    add(events, e);
}
// A compact array event per comparison. The two resulting IDs are read
// from records[] after the C exchange, never sorted again by the client.
void recordPair(Json *steps, int j, int moved, int outer, Node **records) {
    int row[] = {j - 1, j, moved, outer, records[j-1]->id, records[j]->id};
    add(steps, cJSON_CreateIntArray(row, 6));
    if (moved) movements++;
}
static Json *diagram(void) {
    Json *d = currentState(), *r;
    each(r, get(d, "nodes")) {
        cJSON_DeleteItemFromObject(r, "text");
        cJSON_DeleteItemFromObject(r, "path");
    }
    each(r, get(d, "bin")) cJSON_DeleteItemFromObject(r, "tree");
    cJSON_DeleteItemFromObject(d, "done");
    return d;
}
static void remember(Json *item) {
    char *s = cJSON_PrintUnformatted(item);
    if (!s) return;
    size_t len = strlen(s);
    while (used && (used == HISTORY || bytes + len > BUDGET)) removeOldest();
    logbook[(first + used++) % HISTORY] = s;
    bytes += len;
}
static Json *poll(Json *in) {
    int since = integer(in, "since"), oldest = number - used;
    int gap = since < oldest || since > number || !eq(str(in,"session"), session);
    int cursor = gap ? oldest : since;
    Json *out = obj(), *items = arr();
    size_t sent = 0;
    while (cursor < number && sent < 512 * 1024 && cursor - (gap ? oldest : since) < 16) {
        const char *s = logbook[(first + cursor - oldest) % HISTORY];
        add(items, cJSON_CreateRaw(s));
        sent += strlen(s);
        cursor++;
    }
    put(out, "items", items);
    num(out, "cursor", cursor);
    num(out, "latest", number);
    num(out, "gap", gap);
    num(out, "oldest", oldest);
    putstr(out, "session", session);
    num(out, "revision", revision);
    if (gap || revision != integer(in, "revision")) put(out, "data", currentState());
    return out;
}
static int changed(const char *op) {
    return !(eq(op,"state") || eq(op,"list") || eq(op,"open") || eq(op,"tree") ||
             eq(op,"search") || eq(op,"binSearch") || eq(op,"sort"));
}
Json *request(const char *op, Json *in) {
    // Terminal delegates to the same implementation inside a single boundary.
    if (operation) return dispatch(op, in);
    if (!session[0]) {
#ifdef _WIN32
        long pid = (long)GetCurrentProcessId();
#else
        long pid = (long)getpid();
#endif
        snprintf(session, sizeof session, "%.0f-%ld", millis(), pid);
        atexit(freeJournal);
    }
    if (eq(op, "events")) return poll(in);
    if (eq(op,"init") || eq(op,"state") || eq(op,"list") || eq(op,"viewSearch") ||
        eq(op,"history") || eq(op,"bin") || eq(op,"jobs")) {
        Json *r = dispatch(eq(op,"viewSearch") ? "search" : op, in);
        if (r && eq(op,"viewSearch")) cJSON_DeleteItemFromObject(r,"data");
        if (r) num(r, "revision", revision);
        return r;
    }
    double start = millis();
    operation = obj();
    events = arr();
    eventNo = allocated = released = visits = movements = 0;
    searching = eq(op, "open");
    purging = 0;
    num(operation, "id", ++number);
    num(operation, "time", start);
    const char *src = str(in,"source");
    putstr(operation, "source", eq(op,"terminal") ? "Terminal" :
               (*src && strlen(src) <= 60 ? src : "Local API"));
    Json *params = obj(), *x;
    each(x,in) {
        if (eq(x->string,"text") || eq(x->string,"original")) {
            num(params, eq(x->string,"text") ? "textBytes" : "originalBytes", strlen(str(in,x->string)));
        } else if (!eq(x->string,"source") && !get(params,x->string))
            put(params,x->string,cJSON_Duplicate(x,1));
    }
    put(operation, "args", params);
    put(operation, "before", diagram());
    Json *r = dispatch(op, in);
    const char *name = r && !eq(str(r,"op"),"state") ? str(r,"op") : op;
    if (r && changed(str(r,"op"))) revision++;
    if (!r) {
        // An atomic rollback has no committed intermediate mutations.
        drop(events);
        events = arr();
        eventNo = 0;
        event("status","error",eq(op,"terminal") ? "terminal" : "dispatch",0,0);
        putstr(operation,"error",failure);
        if (strstr(failure, "Reloaded previous")) revision++;
    } else {
        if (!eventNo) event("status",name,eq(op,"terminal")?"terminal":"dispatch",integer(r,"id"),0);
        putstr(operation,"input",str(r,"input"));
        num(operation,"result",integer(r,"id"));
        if (get(r,"output")) putstr(operation,"output",str(r,"output"));
        if (get(r,"steps") && eq(name,"sort")) {
            const char *keys[] = {"steps","start","order"};
            for (int i = 0; i < 3; i++)
                cJSON_AddItemReferenceToObject(operation, keys[i], get(r,keys[i]));
            visits = integer(r,"comparisons");
        }
        num(r,"operationId",number);
        num(r,"revision",revision);
    }
    putstr(operation, "op", name);
    num(operation, "ok", r != NULL);
    num(operation, "comparisons", visits);
    num(operation, "moves", movements);
    num(operation, "allocated", allocated);
    num(operation, "freed", released);
    put(operation, "events", events);
    put(operation, "after", diagram());
    num(operation, "ms", millis() - start);
    remember(operation);
    drop(operation);
    operation = events = NULL;
    searching = purging = 0;
    return r;
}
