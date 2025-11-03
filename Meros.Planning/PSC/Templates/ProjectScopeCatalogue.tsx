import React from "react";
import { TypeContext } from "../../../../Framework/Signum/React/Lines";
import { ProjectEntity } from "../../../Meros.Project/Meros.Project";
import { SearchValueLine } from "../../../../Framework/Signum/React/Search";
import {
  PSCMessage, ProjectAssumptionEntity, ProjectChangeRequestEntity, ProjectConstraintEntity, ProjectDeliverableEntity, GoalEntity, ProjectRequirementEntity,
  ProjectServiceEntity, ServiceTemplateEntity
} from "../Meros.Planning.PSC";
import Goals from "./Goals";
import { toLite } from "@framework/Signum.Entities";
import { Navigator } from "@framework/Navigator";
import PSCModal from "./PSCModal";
import Requirements from "./Requirements";
import Assumptions from "./Assumptions";
import Constrains from "./Constrains";
import { ServiceTemplates } from "./ServiceTemplates";
import { PSCClient } from "../PSCClient";
import Deliverables from "./Deliverables";
import ChangeRequests from "./ChangeRequests";
import { TypeHelpIcon } from "@extensions/Signum.Help/HelpWidget";
import Services from "./Services";

export function ProjectScopeCatalogue(p: { ctx: TypeContext<ProjectEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns:6 })
  return (

  <div className="">
    <div className="col-sm-6">                  
        <fieldset>
          <legend>{PSCMessage.ScopeCatalogue.niceToString()}</legend>
          {Navigator.isCreable(ServiceTemplateEntity, { customComponent: true, isEmbedded: true }) && <button className='btn btn-sm btn-outline-secondary' onClick={e => {
            e.preventDefault();
            PSCModal.show(ServiceTemplateEntity.nicePluralName(), ref => <ServiceTemplates innerRef={ref} />)
          }}>{ServiceTemplateEntity.nicePluralName()}</button>}
          <button className='btn btn-sm btn-outline-secondary ms-2' onClick={e => {
            e.preventDefault();
            PSCClient.API.exportPSCToExcel(toLite(p.ctx.value));
          }}>{PSCMessage.ExportToExcel.niceToString()}</button>

          {Navigator.isViewable(GoalEntity) && <SearchValueLine ctx={ctx}
            label={() => <span>{GoalEntity.nicePluralName()} <TypeHelpIcon className="ms-1" type={GoalEntity.typeName} /></span>}
            findOptions={{ queryName: GoalEntity, filterOptions: [{ token: GoalEntity.token(g => g.domain), value: p.ctx.value, frozen: true }] }}
            isLink
            onExplore={svc => PSCModal.show(GoalEntity.nicePluralName(), ref => <Goals domain={toLite(p.ctx.value)} innerRef={ref} />)
              .then(() => Promise.resolve(true))}
          />}
          {Navigator.isViewable(ProjectRequirementEntity) && <SearchValueLine ctx={ctx}
            label={() => <span>{ProjectRequirementEntity.nicePluralName()} <TypeHelpIcon className="ms-1" type={ProjectRequirementEntity.typeName} /></span>}
            findOptions={{ queryName: ProjectRequirementEntity, filterOptions: [{ token: ProjectRequirementEntity.token(g => g.domain), value: ctx.value, frozen: true }] }}
            isLink
            onExplore={svc => PSCModal.show(ProjectRequirementEntity.nicePluralName(), ref => <Requirements domain={toLite(ctx.value)} innerRef={ref} />)
              .then(() => Promise.resolve(true))}
          />}
          {Navigator.isViewable(ProjectAssumptionEntity) && <SearchValueLine ctx={ctx}
            label={() => <span>{ProjectAssumptionEntity.nicePluralName()} <TypeHelpIcon className="ms-1" type={ProjectAssumptionEntity.typeName} /></span>}
            findOptions={{ queryName: ProjectAssumptionEntity, filterOptions: [{ token: ProjectAssumptionEntity.token(g => g.domain), value: ctx.value, frozen: true }] }}
            isLink
            onExplore={svc => PSCModal.show(ProjectAssumptionEntity.nicePluralName(), ref => <Assumptions domain={toLite(ctx.value)} innerRef={ref} />)
              .then(() => Promise.resolve(true))}
          />}
          {Navigator.isViewable(ProjectConstraintEntity) && <SearchValueLine ctx={ctx}
            label={() => <span>{ProjectConstraintEntity.nicePluralName()} <TypeHelpIcon className="ms-1" type={ProjectConstraintEntity.typeName} /></span>}
            findOptions={{ queryName: ProjectConstraintEntity, filterOptions: [{ token: ProjectConstraintEntity.token(g => g.domain), value: ctx.value, frozen: true }] }}
            isLink
            onExplore={svc => PSCModal.show(ProjectConstraintEntity.nicePluralName(), ref => <Constrains domain={toLite(ctx.value)} innerRef={ref} />)
              .then(() => Promise.resolve(true))}
          />}
          {Navigator.isViewable(ProjectServiceEntity) && <SearchValueLine ctx={ctx}
            label={() => <span>{ProjectServiceEntity.nicePluralName()} <TypeHelpIcon className="ms-1" type={ProjectServiceEntity.typeName} /></span>}
            findOptions={{ queryName: ProjectServiceEntity, filterOptions: [{ token: ProjectServiceEntity.token(g => g.domain), value: ctx.value, frozen: true }] }}
            isLink
            onExplore={svc => PSCModal.show(ProjectServiceEntity.nicePluralName(), ref => <Services domain={toLite(ctx.value)} innerRef={ref} />)
              .then(() => Promise.resolve(true))}
          />}
          {Navigator.isViewable(ProjectDeliverableEntity) && <SearchValueLine ctx={ctx}
            label={() => <span>{ProjectDeliverableEntity.nicePluralName()} <TypeHelpIcon className="ms-1" type={ProjectDeliverableEntity.typeName} /></span>}
            findOptions={{ queryName: ProjectDeliverableEntity, filterOptions: [{ token: ProjectDeliverableEntity.token(g => g.domain), value: ctx.value, frozen: true }] }}
            isLink
            onExplore={svc => PSCModal.show(ProjectDeliverableEntity.nicePluralName(), ref => <Deliverables domain={toLite(ctx.value)} innerRef={ref} />)
              .then(() => Promise.resolve(true))}
          />}
          {Navigator.isViewable(ProjectChangeRequestEntity) && <SearchValueLine ctx={ctx}
            label={() => <span>{ProjectChangeRequestEntity.nicePluralName()} <TypeHelpIcon className="ms-1" type={ProjectChangeRequestEntity.typeName} /></span>}
            findOptions={{ queryName: ProjectChangeRequestEntity, filterOptions: [{ token: ProjectChangeRequestEntity.token(g => g.domain), value: ctx.value, frozen: true }] }}
            isLink
            onExplore={svc => PSCModal.show(ProjectChangeRequestEntity.nicePluralName(), ref => <ChangeRequests domain={toLite(ctx.value)} innerRef={ref} />)
              .then(() => Promise.resolve(true))}
          />}
        </fieldset>
    </div>
  </div>

  );
}


