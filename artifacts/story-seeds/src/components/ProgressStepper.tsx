interface Props {
  currentStep: 1 | 2 | 3;
}

const STEPS = [
  { icon: "🎙️", label: "Set Up Voices" },
  { icon: "✨", label: "Build Story" },
  { icon: "🌙", label: "Listen" },
];

export function ProgressStepper({ currentStep }: Props) {
  return (
    <div className="progress-stepper">
      {STEPS.map((step, i) => {
        const num = (i + 1) as 1 | 2 | 3;
        const isActive = num === currentStep;
        const isDone = num < currentStep;
        return (
          <div key={i} className="stepper-row">
            <div className={`stepper-item${isActive ? " stepper-active" : isDone ? " stepper-done" : ""}`}>
              <div className={`stepper-circle${isActive ? " circle-active" : isDone ? " circle-done" : ""}`}>
                <span className="stepper-icon">{isDone ? "✓" : step.icon}</span>
              </div>
              <span className="stepper-label">{step.label}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`stepper-connector${isDone ? " connector-done" : ""}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}
