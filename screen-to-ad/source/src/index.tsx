import React from "react";
import { Composition, registerRoot } from "remotion";
import { Ad } from "./Ad";
import { AD } from "./lib";
import { DeskRec, PhoneRec } from "./Recordings";
const c = { fps: 30, durationInFrames: AD.durationInFrames };
registerRoot(() => <>
  <Composition id="rec-phone" component={PhoneRec} width={780} height={1688} {...c} />
  <Composition id="rec-desk" component={DeskRec} width={1440} height={900} {...c} />
  <Composition id="ad-9x16" component={Ad} width={1080} height={1920} {...c} />
  <Composition id="ad-16x9" component={Ad} width={1920} height={1080} {...c} />
</>);
