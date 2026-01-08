import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, CheckboxLine, FormGroup, EnumLine } from '@framework/Lines'
import { Tabs, Tab } from 'react-bootstrap';
import { ProjectClassificationEntity, ProjectClassificationMessage, ProjectClassificationType, ProjectEntity, ProjectMessage, ProjectPhase, ProjectTab } from '../Meros.Project';
import { ProjectClient, ProjectItemsComponent } from '../ProjectClient';
import { EntityLink } from '../../../Framework/Signum/React/Search';
import ProjectClassificationModal from './ProjectClassification';
import { JavascriptMessage, toLite } from '../../../Framework/Signum/React/Signum.Entities';
import { Finder } from '../../../Framework/Signum/React/Finder';
import { useForceUpdate } from '../../../Framework/Signum/React/Hooks';
import { Navigator } from '../../../Framework/Signum/React/Navigator';

export default function Project(p: { ctx: TypeContext<ProjectEntity> }): React.JSX.Element | string {
  const forceUpdate = useForceUpdate();

  const info = Finder.useInDBMany(p.ctx.value, {
    isAdmin: ProjectEntity.token(prj => prj.entity).expression("IsAdmin"),
  });

  if (info === undefined)
    return JavascriptMessage.loading.niceToString();

  var ctx = p.ctx.subCtx({ readOnly: p.ctx.value.state == "Archived" ? true : undefined });
  var ctxBasic = ctx.subCtx({ formGroupStyle: "Basic" });

  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctxBasic.subCtx(p => p.name)} />
          <div className="row">
            <div className="col-sm-6">
              <EntityLine ctx={ctxBasic.subCtx(p => p.manager)} />
            </div>
            <div className="col-sm-6">
              <EnumLine ctx={ctxBasic.subCtx(a => a.classificationType)} readOnly extraButtons={c => [
                <button className='btn btn-sm btn-outline-secondary' type="button" disabled={info?.isAdmin ? undefined : true}
                  onClick={async e => {
                    e.preventDefault();
                    await ProjectClassificationModal.show(toLite(ctx.value));
                    var pack = await Navigator.API.fetchEntityPack(toLite(ctx.value));
                    ctx.frame!.onReload(pack);
                  }}>
                  {ProjectClassificationEntity.niceName()}
                </button>
              ]} />
            </div>
          </div>

        </div>
        <div className="col-sm-6">

          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctxBasic.subCtx(p => p.state)} readOnly />
            </div>
            <div className="col-sm-6">
              <AutoLine ctx={ctxBasic.subCtx(p => p.phase)} mandatory={ctx.value.state == 'Active' ? true : undefined} />
            </div>
          </div>


          <div className="row">
            <div className="col-sm-4">
              <AutoLine ctx={ctxBasic.subCtx(p => p.plannedStartDate)} />
            </div>
            <div className="col-sm-4">
              <AutoLine ctx={ctxBasic.subCtx(p => p.plannedEndDate)} />
            </div>
            <div className="col-sm-4">
              {ProjectEntity.tryPropertyRoute(p => p.averageDailyRate) && <AutoLine ctx={ctxBasic.subCtx(p => p.averageDailyRate)} />}
            </div>
          </div>
        </div>
      </div>

      <Tabs id="appTabs" defaultActiveKey={getDefaultTab() ?? ProjectTab.value("Planning")} onSelect={(eventKey, e) => setDefaultTab(eventKey)} >
        {ProjectTab.values().filter(a => ProjectClient.hasProjectItems(a))
          .map(tab => <Tab eventKey={tab} key={tab}  title={ProjectTab.niceToString(tab)} onSelect={() => setDefaultTab(tab)} >
            <ProjectItemsComponent ctx={ctx} tab={tab} />
          </Tab>)
        }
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
