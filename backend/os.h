#ifndef DSA_OS_H
#define DSA_OS_H
#include "vendor/cJSON.h"
#include <ctype.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#ifdef _WIN32
int _stricmp(const char *, const char *);
int _strnicmp(const char *, const char *, size_t);
#define strcasecmp _stricmp
#define strncasecmp _strnicmp
#else
#include <strings.h>
#endif
typedef cJSON Json;
#define get cJSON_GetObjectItemCaseSensitive
#define obj cJSON_CreateObject
#define arr cJSON_CreateArray
#define num cJSON_AddNumberToObject
#define putstr cJSON_AddStringToObject
#define put cJSON_AddItemToObject
#define add cJSON_AddItemToArray
#define each cJSON_ArrayForEach
#define drop cJSON_Delete
#define LIMIT 256
#define DEPTH 18
#define NAME 81
#define MAXTEXT 8192
#define PATHLEN 1600
#define MAXJOBS 64
#define eq(x, y) (strcmp((x), (y)) == 0)
#define NOW ((int)time(NULL))
static inline const char *str(Json *j, const char *k) {
    Json *v = get(j, k);
    return cJSON_IsString(v) ? v->valuestring : "";
}
static inline int integer(Json *j, const char *k) {
    Json *v = get(j, k);
    return cJSON_IsNumber(v) && v->valueint == v->valuedouble ? v->valueint : 0;
}
static inline void copystr(char *d, size_t cap, const char *s) { snprintf(d, cap, "%s", s); }
#define set(d, s) copystr(d, sizeof(d), s)

typedef struct Node {
    int id, dir, created;
    char name[NAME];
    char *text;
    struct Node *parent, *child, *sibling;
} Node;
typedef struct Bin {
    Node *item;
    int origin, deleted;
    char path[PATHLEN];
    struct Bin *next;
} Bin;
typedef struct {
    Node *root;
    Bin *head;
} Files;
typedef struct Frame {
    Files state;
    char label[180];
    int stamp, id;
    struct Frame *next;
} Frame;
typedef struct Job {
    int id, stamp;
    char name[NAME];
    struct Job *next;
} Job;
extern Files fs;
extern Frame *undoTop, *redoTop;
extern Job *front, *rear, *done;
extern int serial, paused, live;
extern char user[NAME], failure[300];
void *allocate(size_t size);
void release(void *p);
int fail(const char *s);
int valid(const char *s);
Node *lookup(Node *n, int id);
Node *child(Node *p, const char *name);
Node *resolve(Node *base, const char *path);
void pathOf(Node *n, char *path);
int depth(Node *n);
int height(Node *n);
int countNodes(Node *n);
int total(void);
void attach(Node *p, Node *n);
void detach(Node *n);
void writeText(Node *n, const char *s);
Node *newNode(Node *p, const char *name, int dir, const char *s);
void freeTree(Node *n);
void freeFiles(Files f);
Node *cloneTree(Node *src, Node *p, int fresh);
Files snapshot(void);
int transfer(Node *n, Node *p, const char *name, int copy);
void seed(void);
void recycle(Node *n);
Bin **findBin(int id);
int restore(int id);
int purge(int id);
void clearStack(Frame **top);
void push(Frame **top, Files state, const char *label, int stamp);
Frame *pop(Frame **top);
int history(int redo);
int enqueue(Node *n);
int dequeue(void);
int cancelJob(int id);
void freeJobs(void);
int matches(const char *name, const char *key);
void traverse(Node *n, Json *order, Json *hits, const char *key);
void sortFiles(Node *p, const char *key, Json *out, int trace);
Json *encode(void);
int loadState(void);
int saveState(void);
Json *dispatch(const char *op, Json *in);
Json *currentState(void);
void event(const char *kind,const char *action,const char *fn,int id,int ref);
#define TRACE(kind,action,id,ref) event(kind,action,__func__,id,ref)
void memoryChange(int delta);
int traceLookup(void);
int tracePurge(void);
void markPurge(int value);
void freeJournal(void);
void recordPair(Json *steps, int j, int moved, int outer, Node **records);
Json *request(const char *op, Json *in);
Json *terminal(Json *in);
void cleanup(void);
int serve(int port);
#endif
