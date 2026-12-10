import React from "react";
import { Composition } from "remotion";
import { Design, DESIGN_FRAMES } from "./videos/openhouse/Design";
import { OpenHouseShort, FILM_FRAMES } from "./videos/openhouse/Film";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="OpenHouse" component={OpenHouseShort} durationInFrames={FILM_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Design" component={Design} durationInFrames={DESIGN_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
