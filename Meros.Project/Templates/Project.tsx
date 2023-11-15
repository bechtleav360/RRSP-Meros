import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, CheckboxLine } from '@framework/Lines'
import { SearchControl } from '@framework/Search'
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine';
import * as Finder from '@framework/Finder';
import * as Navigator from '@framework/Navigator';
import { useAPI, useForceUpdate } from '@framework/Hooks';
import { toLite, SearchMessage } from '@framework/Signum.Entities';
import { Tabs, Tab } from 'react-bootstrap';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { ExternalProjectMemberEntity, ProjectEntity, ProjectMemberEntity, ProjectMessage, ProtocolAccess } from '../Meros.Project';
import * as AppContext from "@framework/AppContext"


export default function Project(p: { ctx: TypeContext<ProjectEntity> }) {

  var ctx = p.ctx.subCtx({ readOnly: p.ctx.value.state == "Archived" ? true : undefined });
  var ctx4 = ctx.subCtx({ labelColumns: 4 });
  var ctx6 = ctx.subCtx({ labelColumns: 6 });
  var ctxBasic = ctx.subCtx({ formGroupStyle: "Basic" });

  var protocolAccess = useAPI(() => Options.GetProtocolAccess != null ? Options.GetProtocolAccess(ctx.value) :
    p.ctx.value.isNew ? Promise.resolve(ProtocolAccess.value("None")) : 
      Finder.getResultTable({
        queryName: ProjectMemberEntity,
        filterOptions: [
          { token: ProjectMemberEntity.token(a => a.project), value: p.ctx.value },
          { token: ProjectMemberEntity.token(a => a.user), value: AppContext.currentUser }
        ],
        columnOptions: [{ token: ProjectMemberEntity.token(a => a.entity.protocolAccess) }],
        columnOptionsMode: "ReplaceAll"
      }).then(a => a.rows[0]?.columns[0] as ProtocolAccess ?? ProtocolAccess.value("None")),
    [p.ctx.value]);

  const forceUpdate = useForceUpdate();

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctxBasic.subCtx(p => p.name)} helpText={<CheckboxLine formGroupHtmlAttributes={{ className:"ms-2" }} ctx={ctxBasic.subCtx(p => p.isInternalProject)} inlineCheckbox />} />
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

      <Tabs id="appTabs" mountOnEnter>
        <Tab eventKey="basic" title="Basic">
          <label>{ProjectEntity.nicePropertyName(t => t.description)}</label>
          <HtmlEditorLine readOnly={ctx.readOnly} ctx={ctx.subCtx(p => p.description)} /> <br />
        </Tab>

        <Tab eventKey="members" title={ProjectMemberEntity.nicePluralName()}>
          <SearchControl findOptions={{
            queryName: ProjectMemberEntity,
            filterOptions: [
              { token: ProjectMemberEntity.token(a => a.project), value: ctx.value },
              {
                token: ProjectMemberEntity.token(a => a.entity.user).getToString(),
                operation: "Contains",
                value: null,
                pinned: { label: SearchMessage.Search.niceToString(), splitValue: true, active: "WhenHasValue" },
              }
            ],
          }}
            create={!Options.HasSyncIntegration(ctx.value)}
            onCreate={() =>
              Finder.find<UserEntity>({
                queryName: UserEntity,
                filterOptions: [{
                  token: UserEntity.token(a => a.entity).expression("Projects").notAny(),
                  value: ctx.value,
                }]
              }).then(u => Navigator.view(ProjectMemberEntity.New({
                project: toLite(ctx.value),
                protocolAccess: "Read",
                projectAccess: "Write",
                user: u
              })))
            } />
          <hr />
          <h4>{ProjectMessage.ExternalProjectMembersForMeetingProtocols.niceToString()} </h4>
          <SearchControl findOptions={{
            queryName: ExternalProjectMemberEntity,
            filterOptions: [
              { token: ExternalProjectMemberEntity.token(a => a.project), value: ctx.value, frozen: true },
              {
                token: ExternalProjectMemberEntity.token(a => a.entity).getToString(),
                operation: "Contains",
                value: null,
                pinned: { label: SearchMessage.Search.niceToString(), splitValue: true, active: "WhenHasValue" },
              }
            ],
          }}
            create={protocolAccess == "Write"}
          />
        </Tab>
      </Tabs>
    </div>
  );
}

export namespace Options {
  export let HasSyncIntegration = (p: ProjectEntity) => false;
  export let GetProtocolAccess : (p: ProjectEntity) => Promise<ProtocolAccess>;
}
