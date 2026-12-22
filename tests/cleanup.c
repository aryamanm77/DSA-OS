#include "../backend/os.h"
#include <assert.h>
// Account for cJSON allocations separately from owned C records.
static int jsonLive;
static void *take(size_t size) {
    void *p = malloc(size);
    if (p) jsonLive++;
    return p;
}
static void give(void *p) {
    if (p) jsonLive--;
    free(p);
}
int main(void) {
    cJSON_Hooks hooks = {take, give};
    cJSON_InitHooks(&hooks);
    for (int i = 0; i < 50; ++i) {
        seed();
        for (int k = 0; k < 30; ++k) {
            push(&undoTop, snapshot(), "create", NOW);
            newNode(lookup(fs.root,5),"sample",0,"some data");
            recycle(lookup(fs.root,serial));
            assert(enqueue(lookup(fs.root,11)));
        }
        assert(history(0)); assert(history(1)); assert(dequeue());
        Json *j = encode();
        drop(j);
        Json *input = obj();
        num(input, "parent", 5);
        putstr(input, "key", "name");
        Json *q = request("sort", input);
        assert(q);
        drop(q);
        drop(input);
        freeJournal();
        cleanup();
        assert(live == 0 && jsonLive == 0);
    }
    puts("PASS  50 cleanup cycles, 1500 snapshots. Zero outstanding tracked records and JSON allocations.");
    return 0;
}
