import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, CheckboxLine, FormGroup, EnumLine, FontAwesomeIcon } from '@framework/Lines'
import { Tabs, Tab } from 'react-bootstrap';
import { IDomainEntity, MemberEntity, ProjectClassificationEntity, ProjectClassificationMessage, ProjectClassificationType, ProjectEntity, ProjectMessage, ProjectPhase, ProjectTab } from '../Meros.Project';
import { ProjectClient, ProjectItemsComponent } from '../ProjectClient';
import { EntityLink } from '@framework/Search';
import ProjectClassificationModal from './ProjectClassification';
import { JavascriptMessage, Lite, getToString, toLite } from '@framework/Signum.Entities';
import { Finder } from '@framework/Finder';
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks';
import { Navigator } from '@framework/Navigator';
import { LinkButton } from '../../../Framework/Signum/React/Basics/LinkButton';
import { Constructor } from '../../../Framework/Signum/React/Constructor';
import MessageModal from '../../../Framework/Signum/React/Modals/MessageModal';
import { UserEntity } from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization';
import { getTypeInfo } from '@framework/Reflection';
import { DashboardEntity } from '../../../Framework/Extensions/Signum.Dashboard/Signum.Dashboard';

export default function Project(p: { ctx: TypeContext<ProjectEntity> }): React.JSX.Element | string {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx.subCtx({ readOnly: p.ctx.value.state == "Archived" ? true : undefined });
  var ctxBasic = ctx.subCtx({ formGroupStyle: "Basic" });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctxBasic.subCtx(p => p.name)} />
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

      <div className="row">
        <div className="col-sm-3">
          <DomainManager ctx={ctxBasic.subCtx(p => p.manager)} domain={ctx.value} />
        </div>
        <div className="col-sm-3">
          <EnumLine ctx={ctxBasic.subCtx(a => a.classificationType)} readOnly extraButtons={c => [
            ProjectClassificationEntity.tryTypeInfo() &&
            <button className='btn btn-sm btn-outline-secondary' type="button" disabled={ctx.readOnly ? true : undefined}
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
        <div className="col-sm-6">
          <EntityLine ctx={ctxBasic.subCtx(p => p.defaultDashboard)} findOptions={{
            queryName: DashboardEntity,
            filterOptions: [{ token: DashboardEntity.token(d => d.entityType!.entity!.cleanName), value: ctx.value.Type }]
          }} />
        </div>
      </div>


      <Tabs id="appTabs" defaultActiveKey={getDefaultTab() ?? ProjectTab.value("Planning")} onSelect={(eventKey, e) => setDefaultTab(eventKey)} >
        {ProjectTab.values().filter(a => ProjectClient.hasProjectItems(a))
          .map(tab => <Tab eventKey={tab} key={tab} title={ProjectTab.niceToString(tab)} onSelect={() => setDefaultTab(tab)} >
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

export function DomainManager(p: { ctx: TypeContext<Lite<UserEntity> | null>, domain: IDomainEntity }) : React.JSX.Element {
  const forceUpdate = useForceUpdate();
  var fo = {
    queryName: MemberEntity,
    filterOptions: [
      { token: MemberEntity.token(m => m.domain), value: p.domain },
      { token: MemberEntity.token(m => m.user), value: p.ctx.value },
    ]
  };

  const managerMember = useAPI(() => !p.ctx.value || p.domain.isNew ? Promise.resolve(null) : Finder.fetchLites(fo)
    .then(list => list.singleOrNull()), [p.ctx.value, p.domain], { avoidReset: true });

  return (<EntityLine ctx={p.ctx.subCtx({ formGroupStyle: 'Basic' })}
    onChange={async () => {
      if (!p.ctx.value || p.domain.isNew || await Finder.getQueryValue(fo.queryName, fo.filterOptions) != 0) {
        forceUpdate();
        return;
      }

      var res = await MessageModal.show({
        title: ProjectMessage.IsNotAMember.niceToString(),
        message: ProjectMessage.User0IsNotAMemberOfThis1YetPleaseAddHimAsAMember.niceToString(getToString(p.ctx.value), getTypeInfo(p.domain.Type).niceName!),
        buttons: 'ok_cancel'
      });
      if (res == 'ok') {
        var m = await Constructor.construct(MemberEntity, { domain: toLite(p.domain), user: p.ctx.value! });
        if (m)
          await Navigator.view(m);
      }
      forceUpdate();
    }}
    helpText={!p.ctx.value || p.domain.isNew || managerMember ? undefined : <LinkButton href='#'  className='text-danger'
      title={ProjectMessage.User0IsNotAMemberOfThis1YetPleaseAddHimAsAMember.niceToString(getToString(p.ctx.value), ProjectEntity.niceName())}
      onClick={e => {
        e.preventDefault();
        Constructor.construct(MemberEntity, { domain: toLite(p.domain), user: p.ctx.value! }).then(m => m && Navigator.view(m)).then(() => forceUpdate());
      }}><FontAwesomeIcon className='me-1' icon='warning' color='red' />{ProjectMessage.IsNotAMember.niceToString()}</LinkButton>
    }
  />);
}
