import React from "react";
import { Composition } from "remotion";
import calendar from "../calendar.json";
import { DATA, SIZES, Format } from "./lib";
import { Explainer } from "./templates/Explainer";
import { Quiz } from "./templates/Quiz";
import { Offer } from "./templates/Offer";

const TEMPLATES: Record<string, React.FC<{ id: string; qa?: boolean }>> = { explainer: Explainer, quiz: Quiz, offer: Offer };

// One calendar row becomes one composition per format. No format has its own copy of a scene.
export const Root: React.FC = () => (
  <>
    {calendar.pieces.flatMap((p) =>
      calendar.formats.map((f) => (
        <Composition
          key={p.id + f}
          id={`${p.id}-${f}`}
          component={TEMPLATES[p.template]}
          durationInFrames={DATA[p.id].durationInFrames}
          fps={30}
          width={SIZES[f as Format][0]}
          height={SIZES[f as Format][1]}
          defaultProps={{ id: p.id, qa: false }}
        />
      )),
    )}
  </>
);
