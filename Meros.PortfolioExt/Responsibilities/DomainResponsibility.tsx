import React from "react";
import { AutoLine, CheckboxLine, FontAwesomeIcon, TypeContext } from "@framework/Lines";
import { DomainRoleEntity } from "../../Meros.Project/Meros.Project";
import { IconTypeaheadLine, parseIcon } from "@framework/Components/IconTypeahead";
import { useForceUpdate } from "@framework/Hooks";
import { DomainResponsibilityEntity } from "../Responsibilities/Meros.PortfolioExt.Responsibilities";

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
          <CheckboxLine ctx={ctx.subCtx(a => a.onlyOneMember)} inlineCheckbox='block' />
          <CheckboxLine ctx={ctx.subCtx(a => a.displayAsOwner)} inlineCheckbox='block' />
        </div>
      </div>
    </div>
  );
}
