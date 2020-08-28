import {
  HistoryEntry,
  MachineConfig,
  MachineEvent,
  TransitionConfig,
  TransitionListener,
  TransitionResult,
} from "./types";

export class StateMachine<
  TState extends string,
  TContext,
  TEvent extends MachineEvent
> {
  private readonly config: MachineConfig<TState, TContext, TEvent>;
  private currentState: TState;
  private context: TContext;
  private readonly history: Array<HistoryEntry<TState, TEvent>> = [];
  private readonly listeners: Array<TransitionListener<TState, TContext, TEvent>> = [];

  constructor(config: MachineConfig<TState, TContext, TEvent>) {
    if (!config.states[config.initial]) {
      throw new Error("Initial state '" + config.initial + "' is not defined in machine '" + config.id + "'.");
    }
    this.config = config;
    this.currentState = config.initial;
    this.context = Object.freeze({ ...config.context });
  }

  public get id(): string {
    return this.config.id;
  }

  public get state(): TState {
    return this.currentState;
  }

  public getContext(): Readonly<TContext> {
    return this.context;
  }

  public getHistory(): ReadonlyArray<HistoryEntry<TState, TEvent>> {
    return this.history.slice();
  }

  public onTransition(listener: TransitionListener<TState, TContext, TEvent>): () => void {
    this.listeners.push(listener);
    return () => {
      const idx = this.listeners.indexOf(listener);
      if (idx !== -1) {
        this.listeners.splice(idx, 1);
      }
    };
  }

  public can(event: TEvent): boolean {
    return this.resolveTransition(event) !== null;
  }

  public send(event: TEvent): TransitionResult<TState, TContext> {
    const matched = this.resolveTransition(event);
    if (!matched) {
      return {
        changed: false,
        state: this.currentState,
        context: this.context,
      };
    }

    const fromState = this.currentState;
    const toState = matched.target;
    const fromNode = this.config.states[fromState];
    const toNode = this.config.states[toState];

    if (!toNode) {
      throw new Error("Target state '" + toState + "' does not exist in machine '" + this.config.id + "'.");
    }

    let nextContext: TContext = this.context;

    if (fromNode.onExit) {
      const updated = fromNode.onExit(nextContext, event);
      if (updated !== undefined) {
        nextContext = Object.freeze({ ...updated });
      }
    }

    if (matched.action) {
      const updated = matched.action(nextContext, event);
      if (updated !== undefined) {
        nextContext = Object.freeze({ ...updated });
      }
    }

    if (toNode.onEnter) {
      const updated = toNode.onEnter(nextContext, event);
      if (updated !== undefined) {
        nextContext = Object.freeze({ ...updated });
      }
    }

    this.currentState = toState;
    this.context = nextContext;

    const entry: HistoryEntry<TState, TEvent> = {
      from: fromState,
      to: toState,
      event,
      timestamp: new Date().toISOString(),
    };
    this.history.push(entry);

    for (const listener of this.listeners.slice()) {
      listener(entry, this.context);
    }

    return {
      changed: true,
      state: this.currentState,
      context: this.context,
    };
  }

  private resolveTransition(
    event: TEvent
  ): TransitionConfig<TState, TContext, TEvent> | null {
    const stateNode = this.config.states[this.currentState];
    if (!stateNode || !stateNode.on) {
      return null;
    }

    const raw = (stateNode.on as { [key: string]: unknown })[event.type];
    if (!raw) {
      return null;
    }

    const candidates: Array<TransitionConfig<TState, TContext, TEvent>> =
      typeof raw === "string"
        ? [{ target: raw as TState }]
        : Array.isArray(raw)
        ? (raw as Array<TransitionConfig<TState, TContext, TEvent>>)
        : [raw as TransitionConfig<TState, TContext, TEvent>];

    for (const candidate of candidates) {
      if (!candidate.guard || candidate.guard(this.context, event)) {
        return candidate;
      }
    }

    return null;
  }
}
