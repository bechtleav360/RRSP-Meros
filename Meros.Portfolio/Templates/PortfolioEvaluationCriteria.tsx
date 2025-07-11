import React from "react";
import { AutoLine, EntityDetail, EntityLine, EntityTable, TypeContext } from "../../../Framework/Signum/React/Lines";
import { PortfolioEntity, PortfolioEvaluationCriteriaEntity } from "../Meros.Portfolio";
import { ProjectRiskMixin } from "../../Meros.Risk/Meros.Risk";
import PortfolioRiskManagement from "./PortfolioRiskManagement";
import { Tabs, Tab } from 'react-bootstrap';
import { FrameMessage } from "@framework/Signum.Entities";
import { addAdditionalTabs } from "../../../Framework/Signum/React/Frames/WidgetEmbedded";

export default function PortfolioEvaluationCriteria(p: { ctx: TypeContext<PortfolioEvaluationCriteriaEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <AutoLine ctx={ctx.subCtx(a => a.subCategory)} />
      <AutoLine ctx={ctx.subCtx(a => a.name)} />
      <AutoLine ctx={ctx.subCtx(a => a.description)} />
      <AutoLine ctx={ctx.subCtx(a => a.weight)} />
      <AutoLine ctx={ctx.subCtx(a => a.reverse)} />
    </div>
  );
}
