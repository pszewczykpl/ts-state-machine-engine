# TypeScript State Machine Engine

A zero-dependency, strongly-typed finite state machine (FSM) library written in TypeScript 3.9 for Node.js 12+. Supports guard predicates, ordered lifecycle hooks (`onExit`, transition `action`, `onEnter`), immutable context updates, event listeners, and transition history tracking.

## Features

- Compile-time type safety for states, events, payloads, and context
- Multiple guarded transitions per event (evaluated in order)
- Deterministic hook lifecycle: `onExit` -> transition `action` -> `onEnter`
- Immutable frozen context snapshots on every transition
- Transition history log and subscribable `onTransition` listeners

## Requirements

- Node.js 12+
- TypeScript 3.9

## Setup & Scripts

```bash
npm install
npm run build
npm test
npm run demo
```

Example test output:

```
[PASS] Order workflow blocks invalid guarded transitions and progresses on valid events
[PASS] onExit, action, and onEnter execute in deterministic order with immutable context
[PASS] onTransition notifies listeners and supports unsubscribe

Summary: 3 passed, 0 failed
```
