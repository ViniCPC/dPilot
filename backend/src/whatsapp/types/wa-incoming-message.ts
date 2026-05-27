export type WaIncomingInteractiveButtonReply = {
  id: string;
  title?: string;
};

export type WaIncomingInteractive = {
  button_reply?: WaIncomingInteractiveButtonReply;
};

export type WaIncomingMessage = {
  id: string;
  from: string;
  timestamp?: string;
  type?: string;
  text?: string;
  interactive?: WaIncomingInteractive;
};
