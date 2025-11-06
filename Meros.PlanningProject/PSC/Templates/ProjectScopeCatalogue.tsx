import React from "react";
import { TypeContext } from "../../../../Framework/Signum/React/Lines";
import { ProjectEntity } from "../../../Meros.Project/Meros.Project";
import { SearchValueLine } from "../../../../Framework/Signum/React/Search";
import {
  PSCMessage, AssumptionEntity, ChangeRequestEntity, ConstraintEntity, DeliverableEntity, GoalEntity, RequirementEntity,
  ServiceEntity, ServiceTemplateEntity
} from "../Meros.PlanningProject.PSC";
import GoalsPSC from "./GoalsPSC";
import { toLite } from "@framework/Signum.Entities";
import { Navigator } from "@framework/Navigator";
import PSCModal from "./PSCModal";
import RequirementsPSC from "./RequirementsPSC";
import Assumptions from "./AssumptionsPSC";
import Constrains from "./ConstrainsPSC";
import { ServiceTemplates } from "./ServiceTemplates";
import { PSCClient } from "../PSCClient";
import DeliverablesPSC from "./DeliverablesPSC";
import ChangeRequestsPSC from "./ChangeRequestsPSC";
import { TypeHelpIcon } from "@extensions/Signum.Help/HelpWidget";
import ServicesPSC from "./ServicesPSC";

export function ProjectScopeCatalogue(p: { ctx: TypeContext<ProjectEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns:6 })
  return (

  <div className="">
    <div className="col-sm-6">                  
        <fieldset>
          <legend>{PSCMessage.ScopeCatalogue.niceToString()}</legend>
          {Navigator.isCreable(ServiceTemplateEntity, { customComponent: true, isEmbedded: true }) && <button type="button" className='btn btn-sm btn-outline-secondary' onClick={e => {
            e.preventDefault();
            PSCModal.show(ServiceTemplateEntity.nicePluralName(), ref => <ServiceTemplates innerRef={ref} />)
          }}>{ServiceTemplateEntity.nicePluralName()}</button>}
          <button type="button" className='btn btn-sm btn-outline-secondary ms-2' onClick={e => {
            e.preventDefault();
            PSCClient.API.exportPSCToExcel(toLite(p.ctx.value));
          }}>{PSCMessage.ExportToExcel.niceToString()}</button>

          {Navigator.isViewable(GoalEntity) && <SearchValueLine ctx={ctx}
            label={() => <span>{GoalEntity.nicePluralName()} <TypeHelpIcon className="ms-1" type={GoalEntity.typeName} /></span>}
            findOptions={{ queryName: GoalEntity, filterOptions: [{ token: GoalEntity.token(g => g.domain), value: p.ctx.value, frozen: true }] }}
            isLink
            onExplore={svc => PSCModal.show(GoalEntity.nicePluralName(), ref => <GoalsPSC domain={toLite(p.ctx.value)} innerRef={ref} />)
              .then(() => Promise.resolve(true))}
          />}
          {Navigator.isViewable(RequirementEntity) && <SearchValueLine ctx={ctx}
            label={() => <span>{RequirementEntity.nicePluralName()} <TypeHelpIcon className="ms-1" type={RequirementEntity.typeName} /></span>}
            findOptions={{ queryName: RequirementEntity, filterOptions: [{ token: RequirementEntity.token(g => g.domain), value: ctx.value, frozen: true }] }}
            isLink
            onExplore={svc => PSCModal.show(RequirementEntity.nicePluralName(), ref => <RequirementsPSC domain={toLite(ctx.value)} innerRef={ref} />)
              .then(() => Promise.resolve(true))}
          />}
          {Navigator.isViewable(AssumptionEntity) && <SearchValueLine ctx={ctx}
            label={() => <span>{AssumptionEntity.nicePluralName()} <TypeHelpIcon className="ms-1" type={AssumptionEntity.typeName} /></span>}
            findOptions={{ queryName: AssumptionEntity, filterOptions: [{ token: AssumptionEntity.token(g => g.domain), value: ctx.value, frozen: true }] }}
            isLink
            onExplore={svc => PSCModal.show(AssumptionEntity.nicePluralName(), ref => <Assumptions domain={toLite(ctx.value)} innerRef={ref} />)
              .then(() => Promise.resolve(true))}
          />}
          {Navigator.isViewable(ConstraintEntity) && <SearchValueLine ctx={ctx}
            label={() => <span>{ConstraintEntity.nicePluralName()} <TypeHelpIcon className="ms-1" type={ConstraintEntity.typeName} /></span>}
            findOptions={{ queryName: ConstraintEntity, filterOptions: [{ token: ConstraintEntity.token(g => g.domain), value: ctx.value, frozen: true }] }}
            isLink
            onExplore={svc => PSCModal.show(ConstraintEntity.nicePluralName(), ref => <Constrains domain={toLite(ctx.value)} innerRef={ref} />)
              .then(() => Promise.resolve(true))}
          />}
          {Navigator.isViewable(ServiceEntity) && <SearchValueLine ctx={ctx}
            label={() => <span>{ServiceEntity.nicePluralName()} <TypeHelpIcon className="ms-1" type={ServiceEntity.typeName} /></span>}
            findOptions={{ queryName: ServiceEntity, filterOptions: [{ token: ServiceEntity.token(g => g.domain), value: ctx.value, frozen: true }] }}
            isLink
            onExplore={svc => PSCModal.show(ServiceEntity.nicePluralName(), ref => <ServicesPSC domain={toLite(ctx.value)} innerRef={ref} />)
              .then(() => Promise.resolve(true))}
          />}
          {Navigator.isViewable(DeliverableEntity) && <SearchValueLine ctx={ctx}
            label={() => <span>{DeliverableEntity.nicePluralName()} <TypeHelpIcon className="ms-1" type={DeliverableEntity.typeName} /></span>}
            findOptions={{ queryName: DeliverableEntity, filterOptions: [{ token: DeliverableEntity.token(g => g.domain), value: ctx.value, frozen: true }] }}
            isLink
            onExplore={svc => PSCModal.show(DeliverableEntity.nicePluralName(), ref => <DeliverablesPSC domain={toLite(ctx.value)} innerRef={ref} />)
              .then(() => Promise.resolve(true))}
          />}
          {Navigator.isViewable(ChangeRequestEntity) && <SearchValueLine ctx={ctx}
            label={() => <span>{ChangeRequestEntity.nicePluralName()} <TypeHelpIcon className="ms-1" type={ChangeRequestEntity.typeName} /></span>}
            findOptions={{ queryName: ChangeRequestEntity, filterOptions: [{ token: ChangeRequestEntity.token(g => g.domain), value: ctx.value, frozen: true }] }}
            isLink
            onExplore={svc => PSCModal.show(ChangeRequestEntity.nicePluralName(), ref => <ChangeRequestsPSC domain={toLite(ctx.value)} innerRef={ref} />)
              .then(() => Promise.resolve(true))}
          />}
        </fieldset>
    </div>
  </div>

  );
}


