import React from "react";
import { AutoLine, CheckboxLine, FontAwesomeIcon, TypeContext } from "../../../Framework/Signum/React/Lines";
import { DomainResponsibilityEntity, PlannedBudgetEntity, PlannedCapacityEntity } from "../Meros.PortfolioExt";
import { DomainRoleEntity } from "../../Meros.Project/Meros.Project";
import { IconTypeaheadLine, parseIcon } from "../../../Framework/Signum/React/Components/IconTypeahead";
import { useForceUpdate } from "../../../Framework/Signum/React/Hooks";

export default function DomainResponsibility(p: { ctx: TypeContext<DomainResponsibilityEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  var icon = parseIcon(ctx.value.iconName);
  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.domainLevel)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.level)} />
        </div>
      </div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.name)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.shortName)} />
        </div>
      </div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.description)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.dutyDescription)} />
        </div>
      </div>
      <div className="row">
        <div className="col-sm-6">
          <IconTypeaheadLine ctx={ctx.subCtx(a => a.iconName)} extraIcons={["none"]} onChange={forceUpdate} />
          {icon && <FontAwesomeIcon icon={icon} size='2x' />}         
        </div>
        <div className="col-sm-6">
          <CheckboxLine ctx={ctx.subCtx(a => a.onlyOneMember)} inlineCheckbox />
        </div>
      </div>
    </div>
  );
}
