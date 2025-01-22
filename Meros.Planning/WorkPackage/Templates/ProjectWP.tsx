import React from "react";
import { TypeContext } from "../../../../Framework/Signum/React/Lines";
import { ProjectEntity } from "../../../Meros.Project/Meros.Project";
import { SearchControlLoaded, SearchValueController, SearchValueLine } from "../../../../Framework/Signum/React/Search";
import { toLite } from "@framework/Signum.Entities";
import { Finder } from "@framework/Finder";
import { Navigator } from "@framework/Navigator";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { ProjectWorkPackageEntity, ProjectWorkPackageOperation, WorkPackageConfigurationEntity, WorkPackageMessage } from "../../WorkPackage/Meros.Planning.WorkPackage";
import PSCModal from "../../PSC/Templates/PSCModal";
import ProjectWorkPackages from "./ProjectWorkPackages";
import { Constructor } from "../../../../Framework/Signum/React/Constructor";
import * as AppContext from "@framework/AppContext"
import { PlanningRoleEntity } from "../../Base/Meros.Planning.Base";
import { EntityOperationContext, Operations } from "../../../../Framework/Signum/React/Operations";
import { OperationButton } from "../../../../Framework/Signum/React/Operations/EntityOperations";
import { TypeHelpIcon } from "@extensions/Signum.Help/HelpWidget";

export function ProjectWP(p: { ctx: TypeContext<ProjectEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns:6 })
  return (

  <div className="">
    <div className="col-sm-6">
        <fieldset>
          <legend>{WorkPackageMessage.WorkPackages.niceToString()}</legend>
          {<div className='mb-2 text-end'><OperationButton className='btn-sm' eoc={EntityOperationContext.fromTypeContext(ctx, ProjectWorkPackageOperation.SyncWorkPackages)}
            onOperationClick={eoc => {
              eoc.onExecuteSuccess = (pack => {
                Operations.notifySuccess();
                ctx.frame?.frameComponent.forceUpdate();
                return Promise.resolve();
              });
              eoc.click();
              return Promise.resolve();
            }} /></div>}
          {Navigator.isViewable(WorkPackageConfigurationEntity) && <SearchValueLine ctx={ctx}
            create='ifNull'
            onCreate={() => Constructor.construct(WorkPackageConfigurationEntity, { project: toLite(ctx.value) }).then(entity => entity && Navigator.view(entity))}
            valueToken={ProjectEntity.token(a => a.entity).expression<WorkPackageConfigurationEntity>("WorkPackageConfiguration")}
            deps={[ctx.frame?.refreshCount]}
            onExplored={() => ctx.frame?.frameComponent.forceUpdate()}
          />}
          {Navigator.isViewable(PlanningRoleEntity) && <SearchValueLine ctx={ctx}
            findOptions={{ queryName: PlanningRoleEntity, filterOptions: [{ token: PlanningRoleEntity.token(g => g.project), value: p.ctx.value, frozen: true }] }}
          />}
          {/*{Navigator.isViewable(ProjectWorkPackageEntity) && <SearchValueLine ctx={ctx}*/}
          {/*  label={() => <span>{ProjectWorkPackageEntity.nicePluralName()} <TypeHelpIcon className="ms-1" type={ProjectWorkPackageEntity.typeName} /></span>}*/}
          {/*  findOptions={{ queryName: ProjectWorkPackageEntity, filterOptions: [{ token: ProjectWorkPackageEntity.token(g => g.project), value: p.ctx.value, frozen: true }] }}*/}
          {/*  isLink*/}
          {/*  onExplore={svc => PSCModal.show(ProjectWorkPackageEntity.nicePluralName(), ref => <ProjectWorkPackages project={toLite(p.ctx.value)} innerRef={ref} />)*/}
          {/*    .then(() => Promise.resolve(true))}*/}
          {/*/>}*/}
          <button className='btn btn-sm btn-outline-secondary' onClick={e => AppContext.pushOrOpenInTab(`/workPackageDiagramm/${ctx.value.id}`, e)}>{WorkPackageMessage.WorkPackageDiagramm.niceToString()}</button>
        </fieldset>
    </div>
  </div>

  );
}


