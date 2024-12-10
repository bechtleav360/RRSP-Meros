import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, CheckboxLine } from '@framework/Lines'
import { Tabs, Tab } from 'react-bootstrap';
import { ProjectEntity, ProjectMessage, ProjectPhase } from '../Meros.Project';
import { ProjectItemsComponent } from '../ProjectClient';
import { EntityLink } from '../../../Framework/Signum/React/Search';


export default function Project(p: { ctx: TypeContext<ProjectEntity> }): React.JSX.Element {

  var ctx = p.ctx.subCtx({ readOnly: p.ctx.value.state == "Archived" ? true : undefined });
  var ctxBasic = ctx.subCtx({ formGroupStyle: "Basic" });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          
          <AutoLine ctx={ctxBasic.subCtx(p => p.name)} helpText={
            <div className="row">
              <div className="col-sm-6">
                <CheckboxLine formGroupHtmlAttributes={{ className: "ms-2" }} ctx={ctxBasic.subCtx(p => p.isInternalProject)} inlineCheckbox />
              </div>
              {ctx.value.parent && <div className="col-sm-6">
                {ProjectEntity.nicePropertyName(prj => prj.parent)}: <EntityLink lite={ctx.value.parent} />
              </div>}
            </div>} />


        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctxBasic.subCtx(p => p.state)} readOnly />
        </div>
      </div>

      <div className="row mb-2">
        <div className="col-sm-3">
          <EntityLine ctx={ctxBasic.subCtx(p => p.projectManager)} />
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
        <Tab eventKey="Initiating" title={ProjectMessage.Initiation.niceToString()} onSelect={() => setDefaultTab('Initiation')} style={{ minHeight: 450, maxHeight: 450, overflow: 'auto' }}>
          <ProjectItemsComponent ctx={ctx} phase='Initiation' />
        </Tab>
        <Tab eventKey="Planning" title={ProjectMessage.Planning.niceToString()} onSelect={() => setDefaultTab('Planning')} style={{ minHeight: 450, maxHeight: 450, overflow: 'auto' }}>
          <ProjectItemsComponent ctx={ctx} phase='Planning' />
        </Tab>
        <Tab eventKey="Execution" title={ProjectMessage.Execution.niceToString()} onSelect={() => setDefaultTab('Execution')} style={{ minHeight: 450, maxHeight: 450, overflow: 'auto' }}>
          <ProjectItemsComponent ctx={ctx} phase='Execution' />
        </Tab>
        <Tab eventKey="Billing" title={ProjectMessage.Billing.niceToString()} onSelect={() => setDefaultTab('Billing')} style={{ minHeight: 450, maxHeight: 450, overflow: 'auto' }}>
          <ProjectItemsComponent ctx={ctx} phase='Billing' />
        </Tab>
        <Tab eventKey="Configuration" title={ProjectMessage.Configuration.niceToString()} onSelect={() => setDefaultTab('Configuration')} style={{ minHeight: 450, maxHeight:450, overflow: 'auto' }}>
          <ProjectItemsComponent ctx={ctx} phase='Configuration' />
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
