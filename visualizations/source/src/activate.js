// Match pointer and keyboard actions on pivot cells and SVG nodes.
export function activate(onClick) {
  return {
    role: "button",
    tabIndex: 0,
    onClick,
    onKeyDown(event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onClick();
      }
    },
  };
}
