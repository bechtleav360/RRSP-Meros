import * as React from "react";
import "./WizardHeader.css";
import { EnumType } from "@framework/Reflection";
import { useSize } from "@framework/Hooks";
import { classes } from "@framework/Globals";
import { FontAwesomeIcon } from "@framework/Lines";

export function WizardHeaderEnum<TEnum extends string>(p: {
    enumType: EnumType<TEnum>;
    currentValue: TEnum;
    onStepClick?: (step: TEnum) => void;
}): React.ReactElement {

    const values = p.enumType.values();

    const currentIndex = values.indexOf(p.currentValue);
    return <WizardHeader values={values} currentIndex={currentIndex}
        onStepClick={p.onStepClick ? ((index) => p.onStepClick!(values[index])) : undefined} />
}

export function WizardHeader(p: {
    values: React.ReactNode[];
    currentIndex: number;
    onStepClick?: (step: number) => void;
}): React.ReactElement {


    const { size, setContainer } = useSize();

    //   const getProgressPercentage = () => {
    //     const progressRatio = (p.currentIndex) / (p.values.length - 1);
    //     var width = size?.width ?? 0;
    //     return Math.min(progressRatio * width, width);
    //   };
    const circleDiameter = 35; // px, match your CSS

    const getProgressPercentage = () => {
      if (!size?.width || p.values.length <= 1) return 0;
    
      const containerWidth = size.width;
      const stepSpacing = (containerWidth - circleDiameter) / (p.values.length - 1);
    
      const progressPx = p.currentIndex * stepSpacing;
      return (progressPx / containerWidth) * 100;
    };
    return (
        <div className="pmflex-progress-bar" ref={setContainer}>
            <div className="pmflex-progress-line"
                 style={{
                    width: `${getProgressPercentage()}%`,
                  }}
            ></div>

            {p.values.map((step, index) => (
                <div
                    key={String(step)}
                    tabIndex={0}
                    aria-label={`${index + 1} ${step}`}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        p.onStepClick?.(index);
                      }
                    }}
                    className={classes("pmflex-step",
                        p.currentIndex === index ? "active" :
                            p.currentIndex > index ? "completed" : null,
                        p.onStepClick ? "sf-pointer" : undefined)}
                    onClick={() => p.onStepClick?.(index)}
                >
                    <span>
                        {p.currentIndex > index ? <FontAwesomeIcon aria-hidden={true} icon="check" /> : (index + 1)}
                    </span>
                    <div className="pmflex-step-label">{step}</div>
                </div>
            ))}
        </div>
    );
}
