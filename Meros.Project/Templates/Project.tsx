import * as React from 'react'
import { TypeContext, ValueLine, EntityLine } from '@framework/Lines'
import { SearchControl } from '@framework/Search'
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine';
import * as MailingClient from '@extensions/Signum.Mailing/MailingClient';
import * as Finder from '@framework/Finder';
import * as Navigator from '@framework/Navigator';
import { useAPI, useForceUpdate } from '@framework/Hooks';
import { toLite, SearchMessage } from '@framework/Signum.Entities';
import { Tabs, Tab } from 'react-bootstrap';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { ExternalProjectMemberEntity, ProjectEntity, ProjectMemberEntity, ProjectMessage } from '../Meros.Project';


export default function Project(p: { ctx: TypeContext<ProjectEntity> }) {

  var ctx = p.ctx.subCtx({ readOnly: p.ctx.value.state == "Archived" ? true : undefined });
  var ctx4 = ctx.subCtx({ labelColumns: 4 });
  var ctx6 = ctx.subCtx({ labelColumns: 6 });
  var ctxBasic = ctx.subCtx({ formGroupStyle: "Basic" });

  const forceUpdate = useForceUpdate();

  const [refreshCount, setRefressCount] = React.useState<number>(0);
  var rc = p.ctx.frame!.refreshCount + refreshCount;

  var hasStakeholderAccess = Finder.useInDB<boolean>(ctx.value, ProjectEntity.token(p => p.entity).expression("HasStakeholderAccess"));
  var defaultCulture = useAPI(signal => MailingClient.API.getDefaultCulture(), []);

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <ValueLine ctx={ctxBasic.subCtx(p => p.name)} />
        </div>
        <div className="col-sm-6">
          <ValueLine ctx={ctxBasic.subCtx(p => p.state)} readOnly />
        </div>
      {/*  <div className="col-sm-3">*/}
      {/*    <ValueLine ctx={ctxBasic.subCtx(p => p.projectPrefix)} />*/}
      {/*  </div>*/}
      </div>

      <div className="row mb-2">
        <div className="col-sm-3">
          <EntityLine ctx={ctxBasic.subCtx(p => p.projectManager)} />
        </div>
        <div className="col-sm-3">
          <ValueLine ctx={ctxBasic.subCtx(p => p.plannedStartDate)} />
        </div>
        <div className="col-sm-3">
          <ValueLine ctx={ctxBasic.subCtx(p => p.plannedEndDate)} />
        </div>
        {/*<div className="col-sm-3">*/}
        {/*  <ValueLine ctx={ctxBasic.subCtx(p => p.averageDailyRate)} />*/}
        {/*</div>*/}
      </div>

      <Tabs id="appTabs">
        <Tab eventKey="basic" title="Basic">
          <label>{ProjectEntity.nicePropertyName(t => t.description)}</label>
          <HtmlEditorLine readOnly={ctx.readOnly} ctx={ctx.subCtx(p => p.description)} /> <br />
          {/*{!ctx.value.isNew &&*/}
          {/*  <div>*/}
          {/*    <div className="row">*/}
          {/*      <div className="col-sm-4">*/}
          {/*        <h3>{ProjectMessage.Working.niceToString()}</h3>*/}
          {/*        <SearchValueLine ctx={ctx6} deps={[rc]}*/}
          {/*          findOptions={{ queryName: BoardEntity, filterOptions: [{ token: BoardEntity.token(a => a.project), value: ctx.value }] }}*/}
          {/*          create={ctx.value.syncIntegration == null}*/}
          {/*        />*/}
          {/*        <SearchValueLine ctx={ctx6} deps={[rc]}*/}
          {/*          findOptions={{ queryName: ColumnEntity, filterOptions: [{ token: ColumnEntity.token(a => a.project), value: ctx.value }] }}*/}
          {/*        />*/}
          {/*        <SearchValueLine ctx={ctx6} deps={[rc]}*/}
          {/*          findOptions={{ queryName: TaskEntity, filterOptions: [{ token: TaskEntity.token(a => a.project), value: ctx.value }] }}*/}
          {/*          create={ctx.value.syncIntegration == null}*/}
          {/*        />*/}
          {/*        <SearchValueLine ctx={ctx6} deps={[rc]}*/}
          {/*          findOptions={{ queryName: LabelEntity, filterOptions: [{ token: LabelEntity.token(a => a.project), value: ctx.value }] }}*/}
          {/*          create={ctx.value.syncIntegration == null}*/}
          {/*        />*/}
          {/*        <EntityStrip ctx={ctx6.subCtx(p => p.labelTypes)} vertical helpText={<span>{LabelMessage.ControlsTheDropDownListsThatWillBeShownInATaskBoard.niceToString()} </span>} />*/}
          {/*        <SearchValueLine ctx={ctx6} deps={[rc]}*/}
          {/*          findOptions={{ queryName: DynamicTaskScriptEntity, filterOptions: [{ token: DynamicTaskScriptEntity.token(a => a.project), value: ctx.value }] }}*/}
          {/*          create={ctx.value.syncIntegration == null}*/}
          {/*        />*/}
          {/*      </div>*/}
          {/*      <div className="col-sm-4">*/}
          {/*        <h3>{ProjectMessage.Billing.niceToString()}</h3>*/}
          {/*        <SearchValueLine ctx={ctx6} deps={[rc]}*/}
          {/*          findOptions={{ queryName: CustomerEntity, filterOptions: [{ token: CustomerEntity.token(e => e.entity).expression<ProjectEntity[]>("Projects").any(), value: ctx.value }] }}*/}
          {/*          onExplored={() => setRefressCount(n => n + 1)}*/}
          {/*        />*/}
          {/*        <SearchValueLine ctx={ctx6} deps={[rc]}*/}
          {/*          findOptions={{ queryName: OrderEntity, filterOptions: [{ token: OrderEntity.token(e => e.entity).expression<ProjectEntity[]>("Projects").any(), value: ctx.value }] }}*/}
          {/*          onExplored={() => setRefressCount(n => n + 1)}*/}
          {/*        />*/}
          {/*        <SearchValueLine ctx={ctx6} deps={[rc]} create*/}
          {/*          findOptions={{ queryName: OrderPositionEntity, filterOptions: [{ token: OrderPositionEntity.token(a => a.entity.projects).any(), value: ctx.value }] }}*/}
          {/*          onExplored={() => setRefressCount(n => n + 1)}*/}
          {/*        />*/}
          {/*        {BillingScriptEntity.tryTypeInfo() &&*/}
          {/*          <SearchValueLine ctx={ctx6} valueToken={ProjectEntity.token(a => a.entity).expression<BillingScriptEntity>("BillingScript")} deps={[rc]}*/}
          {/*            onExplored={() => setRefressCount(n => n + 1)}*/}
          {/*          />*/}
          {/*        }*/}
          {/*        <SearchValueLine ctx={ctx6} deps={[rc]}*/}
          {/*          findOptions={{ queryName: WorkLogEntity, filterOptions: [{ token: WorkLogEntity.token(a => a.task!.entity!.project), value: ctx.value }] }}*/}
          {/*          valueToken={WorkLogEntity.token(a => a.duration).sum()}*/}
          {/*          label={WorkLogEntity.tryTypeInfo()?.nicePluralName}*/}
          {/*          onExplored={() => setRefressCount(n => n + 1)}*/}
          {/*        />*/}
          {/*        <SearchValueLine ctx={ctx6} deps={[rc]}*/}
          {/*          findOptions={{*/}
          {/*            queryName: WorkLogEntity,*/}
          {/*            filterOptions: [*/}
          {/*              { token: WorkLogEntity.token(a => a.task!.entity!.project), value: ctx.value },*/}
          {/*              { token: WorkLogEntity.token(a => a.entity.billable), operation: "DistinctTo", value: null },*/}
          {/*            ]*/}
          {/*          }}*/}
          {/*          valueToken={WorkLogEntity.token(a => a.duration).sum()}*/}
          {/*          label={ProjectMessage.WorklogsWithOrderPosition.niceToString()}*/}
          {/*          onExplored={() => setRefressCount(n => n + 1)}*/}
          {/*        />*/}
          {/*        <SearchValueLine ctx={ctx6} deps={[rc]}*/}
          {/*          findOptions={{*/}
          {/*            queryName: WorkLogEntity,*/}
          {/*            filterOptions: [*/}
          {/*              { token: WorkLogEntity.token(a => a.task!.entity!.project), value: ctx.value },*/}
          {/*              { token: WorkLogEntity.token(a => a.entity.billable), value: null },*/}
          {/*            ]*/}
          {/*          }}*/}
          {/*          valueToken={WorkLogEntity.token(a => a.duration).sum()}*/}
          {/*          label={ProjectMessage.WorklogsWithoutOrderPosition.niceToString()}*/}
          {/*          onExplored={() => setRefressCount(n => n + 1)}*/}
          {/*        />*/}
          {/*        {LicenseEntity.tryTypeInfo() && <div className="mt-4">*/}
          {/*          <h3>{LicenseEntity.nicePluralName()}</h3>*/}
          {/*          <SearchValueLine ctx={ctx6} deps={[rc]} create*/}
          {/*            findOptions={{ queryName: LicenseEntity, filterOptions: [{ token: LicenseEntity.token(a => a.entity.products).any().append(p => p.projects).any(), value: ctx.value }] }}*/}
          {/*            onExplored={() => setRefressCount(n => n + 1)}*/}
          {/*          />*/}
          {/*        </div>}*/}

          {/*      </div>*/}
          {/*      {protocolAccess && protocolAccess != "None" &&*/}
          {/*        <div className="col-sm-4">*/}
          {/*          <h3>{MeetingProtocolEntity.nicePluralName()}</h3>*/}
          {/*          <SearchValueLine ctx={ctx6} deps={[rc]} create={protocolAccess == "Write"}*/}
          {/*            findOptions={{ queryName: MeetingProtocolEntity, filterOptions: [{ token: MeetingProtocolEntity.token(a => a.project), value: ctx.value }] }}*/}
          {/*            onExplored={() => setRefressCount(n => n + 1)}*/}
          {/*          />*/}
          {/*          <SearchValueLine ctx={ctx6} deps={[rc]} create={protocolAccess == "Write"}*/}
          {/*            findOptions={{ queryName: ProtocolPointEntity, filterOptions: [{ token: ProtocolPointEntity.token(a => a.project), value: ctx.value }] }}*/}
          {/*            onExplored={() => setRefressCount(n => n + 1)}*/}
          {/*          />*/}
          {/*          <SearchValueLine ctx={ctx6} deps={[rc]} create={protocolAccess == "Write"}*/}
          {/*            findOptions={{ queryName: ProtocolPointSubjectEntity, filterOptions: [{ token: ProtocolPointSubjectEntity.token(a => a.project), value: ctx.value }] }}*/}
          {/*            onExplored={() => setRefressCount(n => n + 1)}*/}
          {/*          />*/}
          {/*          <div className="mt-4">*/}
          {/*            <h3>{ProjectStatusReportEntity.nicePluralName()}</h3>*/}
          {/*            <SearchValueLine ctx={ctx6} deps={[rc]} create={protocolAccess == "Write"}*/}
          {/*              findOptions={{ queryName: ProjectStatusReportEntity, filterOptions: [{ token: ProjectStatusReportEntity.token(a => a.project), value: ctx.value }] }}*/}
          {/*              onExplored={() => setRefressCount(n => n + 1)}*/}
          {/*            />*/}
          {/*            <SearchValueLine ctx={ctx6} deps={[rc]} create={protocolAccess == "Write"}*/}
          {/*              findOptions={{ queryName: ProjectStatusReportTemplateEntity, filterOptions: [{ token: ProjectStatusReportTemplateEntity.token(a => a.project), value: ctx.value }] }}*/}
          {/*              onExplored={() => setRefressCount(n => n + 1)}*/}
          {/*            />*/}
          {/*          </div>*/}
          {/*        </div>*/}
          {/*      }*/}
          {/*    </div>*/}
          {/*  </div>*/}
          {/*}*/}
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
            // get Sync integration config
            //create={ctx.value.syncIntegration == null}
            onCreate={() =>
              Finder.find<UserEntity>({
                queryName: UserEntity,
                filterOptions: [{
                  token: UserEntity.token(a => a.entity).expression("Projects").noOne(),
                  value: ctx.value,
                }]
              }).then(u => Navigator.view(ProjectMemberEntity.New({
                project: toLite(ctx.value),
                protocolAccess: "Read",
                projectAccess: "Write",
                user: u
              })))
            } />
          {/*<ValueLine ctx={ctx.subCtx(p => p.addNewUsersAutomatically)} inlineCheckbox="block" readOnly={ctx.value.syncIntegration != null} />*/}
          {/*{ctx.value.syncIntegration && <div className="alert alert-warning">*/}
          {/*  {ProjectMessage.MembersOf0AreImportedFrom1.niceToString(ctx.value.name, ctx.value.syncIntegration.synchronizationType)}*/}
          {/*</div>}*/}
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
            // get protocol access
            //create={protocolAccess == "Write"}
          />
        </Tab>


      </Tabs>
    </div>
  );
}

