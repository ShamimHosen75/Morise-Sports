/** Marks business data the owner hasn't confirmed yet. */
export const Placeholder = ({ show = true, label = 'To be confirmed' }: { show?: boolean; label?: string }) =>
  show ? <span className="tag-placeholder ml-1.5 align-middle" title="Placeholder value until Morise Sports confirms it">{label}</span> : null;
