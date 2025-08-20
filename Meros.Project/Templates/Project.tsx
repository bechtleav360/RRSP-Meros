import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, CheckboxLine } from '@framework/Lines'
import { Tabs, Tab } from 'react-bootstrap';
import { ProjectClassificationEntity, ProjectClassificationMessage, ProjectClassificationType, ProjectEntity, ProjectMessage, ProjectPhase } from '../Meros.Project';
import { ProjectItemsComponent } from '../ProjectClient';
import { EntityLink } from '../../../Framework/Signum/React/Search';
import ProjectClassificationModal from './ProjectClassification';
import { JavascriptMessage, toLite } from '../../../Framework/Signum/React/Signum.Entities';
import { Finder } from '../../../Framework/Signum/React/Finder';

export default function Project(p: { ctx: TypeContext<ProjectEntity> }): React.JSX.Element | string {

  const info = Finder.useInDBMany(p.ctx.value, {
    isAdmin: ProjectEntity.token(prj => prj.entity).expression("IsAdmin"),
    parent: ProjectEntity.token(prj => prj.entity).expression("Parent"),
  });

  if (info === undefined)
    return JavascriptMessage.loading.niceToString();

  var ctx = p.ctx.subCtx({ readOnly: p.ctx.value.state == "Archived" ? true : undefined });
  var ctxBasic = ctx.subCtx({ formGroupStyle: "Basic" });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          {ctx.value.type != 'Program' && <span>{ProjectEntity.nicePropertyName(p => p.classificationType)}: {ctx.value.classificationType && ProjectClassificationType.niceToString(ctx.value.classificationType)}
            <button className='btn btn-sm btn-outline-secondary ms-5' disabled={info?.isAdmin ? undefined : true}
              onClick={e => {
                e.preventDefault();
                ProjectClassificationModal.show(toLite(ctx.value));
              }}>
              {ProjectClassificationEntity.niceName()}
            </button>
          </span>}
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctxBasic.subCtx(p => p.type)} readOnly />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctxBasic.subCtx(p => p.phase)} mandatory={ctx.value.state == 'Active' ? true : undefined} />
        </div>
      </div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctxBasic.subCtx(p => p.name)} helpText={
            <div className="row">
              <div className="col-sm-6">
                <CheckboxLine formGroupHtmlAttributes={{ className: "ms-2" }} ctx={ctxBasic.subCtx(p => p.isInternal)} inlineCheckbox />
              </div>
              {info?.parent && <div className="col-sm-6"> {ProjectMessage.Parent.niceToString()}: <EntityLink lite={info.parent} /></div>}
            </div>} />

        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctxBasic.subCtx(p => p.state)} readOnly />
        </div>
      </div>

      <div className="row mb-2">
        <div className="col-sm-3">
          <EntityLine ctx={ctxBasic.subCtx(p => p.manager)} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctxBasic.subCtx(p => p.plannedStartDate)} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctxBasic.subCtx(p => p.plannedEndDate)} />
        </div>
        <div className="col-sm-3">
          {ProjectEntity.tryPropertyRoute(p => p.averageDailyRate) && <AutoLine ctx={ctxBasic.subCtx(p => p.averageDailyRate)} />}
        </div>
      </div>




      <Tabs id="appTabs" defaultActiveKey={getDefaultTab() ?? "Planning"} onSelect={(eventKey, e) => setDefaultTab(eventKey)} >
        <Tab eventKey="Initiating" title={ProjectMessage.Initiation.niceToString()} onSelect={() => setDefaultTab('Initiation')} >
          <ProjectItemsComponent ctx={ctx} tab='Initiation' />
        </Tab>
        <Tab eventKey="Planning" title={ProjectMessage.Planning.niceToString()} onSelect={() => setDefaultTab('Planning')} >
          <ProjectItemsComponent ctx={ctx} tab='Planning' />
        </Tab>
        <Tab eventKey="Execution" title={ProjectMessage.Execution.niceToString()} onSelect={() => setDefaultTab('Execution')} >
          <ProjectItemsComponent ctx={ctx} tab='Execution' />
        </Tab>
        <Tab eventKey="Billing" title={ProjectMessage.Billing.niceToString()} onSelect={() => setDefaultTab('Billing')} >
          <ProjectItemsComponent ctx={ctx} tab='Billing' />
        </Tab>
        <Tab eventKey="Configuration" title={ProjectMessage.Configuration.niceToString()} onSelect={() => setDefaultTab('Configuration')} >
          <ProjectItemsComponent ctx={ctx} tab='Configuration' />
        </Tab>
      </Tabs>
    </div>
  );
}

function setDefaultTab(eventKey: string | null) {
  window.localStorage.setItem("projectPhase", eventKey ?? "");
}

function getDefaultTab() {
  return window.localStorage.getItem("projectPhase");
}
