export interface MachineEvent {
  type: string;
}

export type GuardFn<TContext, TEvent extends MachineEvent> = (
  context: Readonly<TContext>,
  event: TEvent
) => boolean;

export type ActionFn<TContext, TEvent extends MachineEvent> = (
  context: Readonly<TContext>,
  event: TEvent
) => TContext | void;

export interface TransitionConfig<
  TState extends string,
  TContext,
  TEvent extends MachineEvent
> {
  target: TState;
  guard?: GuardFn<TContext, TEvent>;
  action?: ActionFn<TContext, TEvent>;
}

export interface StateNodeConfig<
  TState extends string,
  TContext,
  TEvent extends MachineEvent
> {
  onEnter?: ActionFn<TContext, TEvent>;
  onExit?: ActionFn<TContext, TEvent>;
  on?: {
    [K in TEvent["type"]]?:
      | TState
      | TransitionConfig<TState, TContext, Extract<TEvent, { type: K }>>
      | Array<TransitionConfig<TState, TContext, Extract<TEvent, { type: K }>>>;
  };
}

export interface MachineConfig<
  TState extends string,
  TContext,
  TEvent extends MachineEvent
> {
  id: string;
  initial: TState;
  context: TContext;
  states: {
    [S in TState]: StateNodeConfig<TState, TContext, TEvent>;
  };
}

export interface HistoryEntry<TState extends string, TEvent extends MachineEvent> {
  from: TState;
  to: TState;
  event: TEvent;
  timestamp: string;
}

export interface TransitionResult<TState extends string, TContext> {
  changed: boolean;
  state: TState;
  context: Readonly<TContext>;
}

export type TransitionListener<
  TState extends string,
  TContext,
  TEvent extends MachineEvent
> = (entry: HistoryEntry<TState, TEvent>, context: Readonly<TContext>) => void;
