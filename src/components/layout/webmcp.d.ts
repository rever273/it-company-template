/** Declarative WebMCP attributes and the matching submit event fields. */
declare namespace astroHTML.JSX {
  interface FormHTMLAttributes {
    toolname?: string;
    tooldescription?: string;
  }
  interface InputHTMLAttributes {
    toolparamdescription?: string;
  }
  interface SelectHTMLAttributes {
    toolparamdescription?: string;
  }
  interface TextareaHTMLAttributes {
    toolparamdescription?: string;
  }
}

interface SubmitEvent {
  readonly agentInvoked?: boolean;
  respondWith?(response: Promise<unknown>): void;
}
