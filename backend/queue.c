#include "os.h"
Job *front, *rear, *done;
int paused;
int enqueue(Node *n) {
    if (!n || n->dir)
        return fail("Select a text file.");
    if (front) {
        int k = 0;
        for (Job *j = front; j; j = j->next)
            k++;
        if (k >= MAXJOBS)
            return fail("Print queue full.");
    }
    Job *j = allocate(sizeof *j);
    set(j->name, n->name);
    j->id = ++serial;
    j->stamp = NOW;
    if (rear)
        rear->next = j;
    else
        front = j;
    rear = j;
    TRACE("queue","enqueue",j->id,n->id);
    return j->id;
}
static void discard(Job **list) {
    while (*list) {
        Job *j = *list;
        *list = j->next;
        release(j);
    }
}
int dequeue(void) {
    if (paused)
        return fail("Resume printing first.");
    if (!front)
        return fail("No waiting jobs.");
    Job *j = front;
    front = j->next;
    if (!front)
        rear = NULL;
    j->stamp = NOW;
    TRACE("queue","dequeue",j->id,front ? front->id : 0);
    j->next = done;
    done = j;
    Job *last = done;
    for (int i = 1; i < MAXJOBS && last->next; i++)
        last = last->next;
    discard(&last->next);
    return j->id;
}
int cancelJob(int id) {
    Job **link = &front, *prev = NULL;
    while (*link && (*link)->id != id) {
        prev = *link;
        link = &prev->next;
    }
    Job *j = *link;
    if (!j)
        return fail("Job not found.");
    *link = j->next;
    if (j == rear)
        rear = prev;
    TRACE("queue","cancel",j->id,j->next ? j->next->id : 0);
    release(j);
    return 1;
}
void freeJobs(void) {
    discard(&front);
    discard(&done);
    rear = NULL;
    paused = 0;
}
