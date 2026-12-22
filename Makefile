CC ?= cc
CFLAGS ?= -std=c11 -O2 -Wall -Wextra
SOURCES := $(wildcard backend/*.c) backend/vendor/cJSON.c
ifeq ($(OS),Windows_NT)
LIBS = -lws2_32
EXE = dsa-os.exe
else
LIBS = -lm
EXE = dsa-os
endif

$(EXE): $(SOURCES) backend/os.h backend/vendor/cJSON.h
	$(CC) $(CFLAGS) $(SOURCES) -o $@ $(LIBS)

test: $(EXE)
	python tests/api.py
