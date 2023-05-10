import * as React from 'react'
import { Modal } from 'react-bootstrap'
import { ProjectEntity, BoardEntity, ColumnEntity, TaskEntity, WorkLogEntity, LabelEntity, ProjectMessage, ProjectMemberEntity, DynamicTaskScriptEntity, ExternalProjectMemberEntity, ProtocolAccess, RiskManagementEmbedded, StakeholderStrategyEmbedded, ProjectEmailTemplateEmbedded, LabelMessage, ProjectOperation, ISO9001SettingsEmbedded } from '../Agile360.Working'
import { TypeContext, ValueLine, EntityLine, EntityDetail, EntityStrip } from '@framework/Lines'
import { SearchControl, SearchValue, SearchValueLine } from '@framework/Search'
import { OrderEntity, OrderPositionEntity, CustomerEntity, BillingScriptEntity } from '../../Billing/Agile360.Billing';
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine';
import * as MailingClient from '@extensions/Signum.Mailing/MailingClient';
import { toNumberFormat } from '@framework/Reflection';
import * as Finder from '@framework/Finder';
import * as Navigator from '@framework/Navigator';
import * as AppContext from '@framework/AppContext';
import * as WorkingClient from '../WorkingClient';
import { useAPI, useInterval, useForceUpdate } from '@framework/Hooks';
import { openModal, IModalProps } from '@framework/Modals';
import { Lite, JavascriptMessage, toLite, SearchMessage, getToString, newMListElement } from '@framework/Signum.Entities';
import ProgressBar from '@framework/Components/ProgressBar';
import { Tabs, Tab } from 'react-bootstrap';
import SyncIntegration from './SyncIntegration';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { ProjectStatusReportEntity, ProjectStatusReportTemplateEntity, MeetingProtocolEntity, ProtocolPointEntity, ProtocolPointSubjectEntity, ISOReportEntity, StakeholderEntity, ProjectRiskEntity, DocumentQMEntity, MilestoneEntity, RoadmapEntity, EventEntity } from '../../ProMT/Agile360.ProMT'
import { LicenseEntity } from '../../License/Agile360.License'
import PushConfluence from './PushConfluence'
import { SyncTypeIcon } from '../WorkingClient'
import { EmailModelEntity } from '@extensions/Signum.Mailing/Signum.Mailing'
import SimpleEmailTemplate from '../../ProMT/Templates/SimpleEmailTemplate'
import { QueryEntity } from '@framework/Signum.Basics'
import { getEncryptedSecret } from '../../ProMT/Cryptography'
import { OperationButton } from '@framework/Operations/EntityOperations'
import { EntityOperationContext } from '@framework/Operations'
import { EmailTemplateEntity, EmailTemplateMessageEmbedded } from '@extensions/Signum.Mailing/Signum.Mailing.Templates'


export default function Project(p: { ctx: TypeContext<ProjectEntity> }) {

  var ctx = p.ctx.subCtx({ readOnly: p.ctx.value.state == "Archived" ? true : undefined });
  var ctx4 = ctx.subCtx({ labelColumns: 4 });
  var ctx6 = ctx.subCtx({ labelColumns: 6 });
  var ctxBasic = ctx.subCtx({ formGroupStyle: "Basic" });

  const forceUpdate = useForceUpdate();

  const [refreshCount, setRefressCount] = React.useState<number>(0);
  var rc = p.ctx.frame!.refreshCount + refreshCount;

  var hasStakeholderAccess = Finder.useInDB<boolean>(ctx.value, ProjectEntity.token(p => p.entity).expression("HasStakeholderAccess"));
  var hasMeetingProtocol = MeetingProtocolEntity.tryTypeInfo() == null ? undefined : Finder.useInDB<number>(ctx.value, ProjectEntity.token(p => p.entity).expression("MeetingProtocols").count(), [refreshCount]);
  var defaultCulture = useAPI(signal => MailingClient.API.getDefaultCulture(), []);

  var eocCreateIsoDocuments = EntityOperationContext.fromTypeContext(ctx, ProjectOperation.CreateISODocuments);

  var protocolAccess = useAPI(() =>
    p.ctx.value.isNew ? Promise.resolve(ProtocolAccess.value("None")) :
      MeetingProtocolEntity.tryTypeInfo() == null ? Promise.resolve(ProtocolAccess.value("None")) :
        MeetingProtocolEntity.typeInfo().minTypeAllowed == "Write" ? Promise.resolve(ProtocolAccess.value("Write")) :
          MeetingProtocolEntity.typeInfo().maxTypeAllowed == "Read" ? Promise.resolve(ProtocolAccess.value("Read")) :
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

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <ValueLine ctx={ctxBasic.subCtx(p => p.name)} />
        </div>
        <div className="col-sm-3">
          <ValueLine ctx={ctxBasic.subCtx(p => p.projectPrefix)} />
        </div>
        <div className="col-sm-3">
          <ValueLine ctx={ctxBasic.subCtx(p => p.state)} readOnly />
        </div>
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
        <div className="col-sm-3">
          <ValueLine ctx={ctxBasic.subCtx(p => p.averageDailyRate)} />
        </div>
      </div>

      <Tabs id="appTabs">
        <Tab eventKey="basic" title="Basic">
          <label>{ProjectEntity.nicePropertyName(t => t.description)}</label>
          <HtmlEditorLine readOnly={ctx.readOnly} ctx={ctx.subCtx(p => p.description)} /> <br />
          {!ctx.value.isNew &&
            <div>
              <div className="row">
                <div className="col-sm-4">
                  <h3>{ProjectMessage.Working.niceToString()}</h3>
                  <SearchValueLine ctx={ctx6} deps={[rc]}
                    findOptions={{ queryName: BoardEntity, filterOptions: [{ token: BoardEntity.token(a => a.project), value: ctx.value }] }}
                    create={ctx.value.syncIntegration == null}
                  />
                  <SearchValueLine ctx={ctx6} deps={[rc]}
                    findOptions={{ queryName: ColumnEntity, filterOptions: [{ token: ColumnEntity.token(a => a.project), value: ctx.value }] }}
                  />
                  <SearchValueLine ctx={ctx6} deps={[rc]}
                    findOptions={{ queryName: TaskEntity, filterOptions: [{ token: TaskEntity.token(a => a.project), value: ctx.value }] }}
                    create={ctx.value.syncIntegration == null}
                  />
                  <SearchValueLine ctx={ctx6} deps={[rc]}
                    findOptions={{ queryName: LabelEntity, filterOptions: [{ token: LabelEntity.token(a => a.project), value: ctx.value }] }}
                    create={ctx.value.syncIntegration == null}
                  />
                  <EntityStrip ctx={ctx6.subCtx(p => p.labelTypes)} vertical helpText={<span>{LabelMessage.ControlsTheDropDownListsThatWillBeShownInATaskBoard.niceToString()} </span>} />
                  <SearchValueLine ctx={ctx6} deps={[rc]}
                    findOptions={{ queryName: DynamicTaskScriptEntity, filterOptions: [{ token: DynamicTaskScriptEntity.token(a => a.project), value: ctx.value }] }}
                    create={ctx.value.syncIntegration == null}
                  />
                </div>
                <div className="col-sm-4">
                  <h3>{ProjectMessage.Billing.niceToString()}</h3>
                  <SearchValueLine ctx={ctx6} deps={[rc]}
                    findOptions={{ queryName: CustomerEntity, filterOptions: [{ token: CustomerEntity.token(e => e.entity).expression<ProjectEntity[]>("Projects").any(), value: ctx.value }] }}
                    onExplored={() => setRefressCount(n => n + 1)}
                  />
                  <SearchValueLine ctx={ctx6} deps={[rc]}
                    findOptions={{ queryName: OrderEntity, filterOptions: [{ token: OrderEntity.token(e => e.entity).expression<ProjectEntity[]>("Projects").any(), value: ctx.value }] }}
                    onExplored={() => setRefressCount(n => n + 1)}
                  />
                  <SearchValueLine ctx={ctx6} deps={[rc]} create
                    findOptions={{ queryName: OrderPositionEntity, filterOptions: [{ token: OrderPositionEntity.token(a => a.entity.projects).any(), value: ctx.value }] }}
                    onExplored={() => setRefressCount(n => n + 1)}
                  />
                  {BillingScriptEntity.tryTypeInfo() &&
                    <SearchValueLine ctx={ctx6} valueToken={ProjectEntity.token(a => a.entity).expression<BillingScriptEntity>("BillingScript")} deps={[rc]}
                      onExplored={() => setRefressCount(n => n + 1)}
                    />
                  }
                  <SearchValueLine ctx={ctx6} deps={[rc]}
                    findOptions={{ queryName: WorkLogEntity, filterOptions: [{ token: WorkLogEntity.token(a => a.task!.entity!.project), value: ctx.value }] }}
                    valueToken={WorkLogEntity.token(a => a.duration).sum()}
                    label={WorkLogEntity.tryTypeInfo()?.nicePluralName}
                    onExplored={() => setRefressCount(n => n + 1)}
                  />
                  <SearchValueLine ctx={ctx6} deps={[rc]}
                    findOptions={{
                      queryName: WorkLogEntity,
                      filterOptions: [
                        { token: WorkLogEntity.token(a => a.task!.entity!.project), value: ctx.value },
                        { token: WorkLogEntity.token(a => a.entity.billable), operation: "DistinctTo", value: null },
                      ]
                    }}
                    valueToken={WorkLogEntity.token(a => a.duration).sum()}
                    label={ProjectMessage.WorklogsWithOrderPosition.niceToString()}
                    onExplored={() => setRefressCount(n => n + 1)}
                  />
                  <SearchValueLine ctx={ctx6} deps={[rc]}
                    findOptions={{
                      queryName: WorkLogEntity,
                      filterOptions: [
                        { token: WorkLogEntity.token(a => a.task!.entity!.project), value: ctx.value },
                        { token: WorkLogEntity.token(a => a.entity.billable), value: null },
                      ]
                    }}
                    valueToken={WorkLogEntity.token(a => a.duration).sum()}
                    label={ProjectMessage.WorklogsWithoutOrderPosition.niceToString()}
                    onExplored={() => setRefressCount(n => n + 1)}
                  />
                  {LicenseEntity.tryTypeInfo() && <div className="mt-4">
                    <h3>{LicenseEntity.nicePluralName()}</h3>
                    <SearchValueLine ctx={ctx6} deps={[rc]} create
                      findOptions={{ queryName: LicenseEntity, filterOptions: [{ token: LicenseEntity.token(a => a.entity.products).any().append(p => p.projects).any(), value: ctx.value }] }}
                      onExplored={() => setRefressCount(n => n + 1)}
                    />
                  </div>}

                </div>
                {protocolAccess && protocolAccess != "None" &&
                  <div className="col-sm-4">
                    <h3>{MeetingProtocolEntity.nicePluralName()}</h3>
                    <SearchValueLine ctx={ctx6} deps={[rc]} create={protocolAccess == "Write"}
                      findOptions={{ queryName: MeetingProtocolEntity, filterOptions: [{ token: MeetingProtocolEntity.token(a => a.project), value: ctx.value }] }}
                      onExplored={() => setRefressCount(n => n + 1)}
                    />
                    <SearchValueLine ctx={ctx6} deps={[rc]} create={protocolAccess == "Write"}
                      findOptions={{ queryName: ProtocolPointEntity, filterOptions: [{ token: ProtocolPointEntity.token(a => a.project), value: ctx.value }] }}
                      onExplored={() => setRefressCount(n => n + 1)}
                    />
                    <SearchValueLine ctx={ctx6} deps={[rc]} create={protocolAccess == "Write"}
                      findOptions={{ queryName: ProtocolPointSubjectEntity, filterOptions: [{ token: ProtocolPointSubjectEntity.token(a => a.project), value: ctx.value }] }}
                      onExplored={() => setRefressCount(n => n + 1)}
                    />
                    <div className="mt-4">
                      <h3>{ProjectStatusReportEntity.nicePluralName()}</h3>
                      <SearchValueLine ctx={ctx6} deps={[rc]} create={protocolAccess == "Write"}
                        findOptions={{ queryName: ProjectStatusReportEntity, filterOptions: [{ token: ProjectStatusReportEntity.token(a => a.project), value: ctx.value }] }}
                        onExplored={() => setRefressCount(n => n + 1)}
                      />
                      <SearchValueLine ctx={ctx6} deps={[rc]} create={protocolAccess == "Write"}
                        findOptions={{ queryName: ProjectStatusReportTemplateEntity, filterOptions: [{ token: ProjectStatusReportTemplateEntity.token(a => a.project), value: ctx.value }] }}
                        onExplored={() => setRefressCount(n => n + 1)}
                      />
                    </div>
                  </div>
                }
              </div>
            </div>
          }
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
            create={ctx.value.syncIntegration == null}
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
          <ValueLine ctx={ctx.subCtx(p => p.addNewUsersAutomatically)} inlineCheckbox="block" readOnly={ctx.value.syncIntegration != null} />
          {ctx.value.syncIntegration && <div className="alert alert-warning">
            {ProjectMessage.MembersOf0AreImportedFrom1.niceToString(ctx.value.name, ctx.value.syncIntegration.synchronizationType)}
          </div>}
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

        <Tab eventKey="options" title="Options">
          <div className="row">
            <div className="col-sm-2">
              <ValueLine ctx={ctx4.subCtx(p => p.dueDateDanger)} formGroupStyle="Basic" formSize="xs" helpText={toNumberFormat("0.00").format(ctx4.value.dueDateDanger / 24) + " days"} onChange={forceUpdate} />
              <ValueLine ctx={ctx4.subCtx(p => p.dueDateWarning)} formGroupStyle="Basic" formSize="xs" helpText={toNumberFormat("0.00").format(ctx4.value.dueDateWarning / 24) + " days"} onChange={forceUpdate} />
              <ValueLine ctx={ctx6.subCtx(p => p.hidePriority)} inlineCheckbox="block" />
              <ValueLine ctx={ctx6.subCtx(p => p.complexTaskCreate)} inlineCheckbox="block" />

            </div>
            <div className="col-sm-3 offset-sm-2">
              <ValueLine ctx={ctx4.subCtx(p => p.trackTaskAssignedLogs)} inlineCheckbox="block" />
              <ValueLine ctx={ctx.subCtx(p => p.shareWorkLogsBetweenMembers)} inlineCheckbox="block" />
              <ValueLine ctx={ctx6.subCtx(p => p.workLogCommentMandatory)} inlineCheckbox="block" />
              <ValueLine ctx={ctx6.subCtx(p => p.alignNewWorklogsToSlotsOf15Mins)} inlineCheckbox="block" />
              <ValueLine ctx={ctx6.subCtx(p => p.dontShowInMyProjectsDropDownMenu)} inlineCheckbox="block" />
            </div>
            <div className="col-sm-4">

              {!ctx.value.isNew && hasMeetingProtocol !== undefined && <fieldset>
                <legend>
                  <ValueLine
                    ctx={ctx6.subCtx(p => p.encryptMeetingProtocols)}
                    inlineCheckbox="block"
                    readOnly={hasMeetingProtocol ? true : undefined}
                    onChange={e => {
                      if (e.newValue) {
                        getEncryptedSecret(toLite(ctx.value)).then(secret => {
                          if (secret != undefined) {
                            ctx.value.encryptedSecret = secret;
                            ctx.value.modified = true;
                          }
                        });
                      }
                      else {
                        ctx.value.encryptedSecret = null;
                        ctx.value.modified = true;
                      }
                    }}
                  />
                </legend>
                <SearchValueLine ctx={ctx6}
                  deps={[rc]}
                  findOptions={{ queryName: MeetingProtocolEntity, filterOptions: [{ token: MeetingProtocolEntity.token(a => a.project), value: ctx.value }] }}
                  onExplored={() => setRefressCount(n => n + 1)}
                />
                {ctx.value.encryptMeetingProtocols && <OperationButton size="sm" eoc={EntityOperationContext.fromTypeContext(ctx, ProjectOperation.ChangeEncryptionPassword)} />}
              </fieldset>
              }
            </div>

          </div>
        </Tab>

        {EventEntity.tryTypeInfo() != null && <Tab eventKey="event" title={EventEntity.nicePluralName()}>
          <div>
            <SearchControl
              findOptions={{
                queryName: EventEntity,
                filterOptions: [
                  { token: EventEntity.token(a => a.project), value: ctx.value },
                ],
              }}
            />
          </div>
        </Tab>}

        {RoadmapEntity.tryTypeInfo() != null && <Tab eventKey="roadmap" title={RoadmapEntity.nicePluralName()}>
          <div>
            <SearchControl
              findOptions={{
                queryName: RoadmapEntity,
                filterOptions: [
                  { token: RoadmapEntity.token(a => a.project), value: ctx.value },
                ],
              }}
            />
          </div>
        </Tab>}

        {MilestoneEntity.tryTypeInfo() != null && <Tab eventKey="milestone" title={MilestoneEntity.nicePluralName()}>
          <div>
            <SearchControl
              findOptions={{
                queryName: MilestoneEntity,
                filterOptions: [
                  { token: MilestoneEntity.token(a => a.project), value: ctx.value },
                ],
              }}
            />
          </div>
        </Tab>}

        <Tab eventKey="iso" title={ProjectEntity.nicePropertyName(p => p.iSO9001Settings)}>
          <div>
            <EntityDetail ctx={ctx4.subCtx(p => p.iSO9001Settings)} avoidFieldSet
              getComponent={(ectx: TypeContext<ISO9001SettingsEmbedded>) => <div className="row">
                  <div className="col-sm-6">
                    <ValueLine ctx={ectx.subCtx(i => i.isAgile)}  />
                    <ValueLine ctx={ectx.subCtx(i => i.hasMoreThanTwoMembers)}  />
                    <ValueLine ctx={ectx.subCtx(i => i.isMoreThan40KService)}  />
                  </div>
                  <div className="col-sm-4">
                    <ValueLine ctx={ectx.subCtx(i => i.iSO9001ProjectType)} readOnly />
                    <EntityLine ctx={ectx.subCtx(i => i.isoReportCreator)} />
                  </div>
                  <div className="col-sm-2">
                    {eocCreateIsoDocuments && (ctx.value.iSO9001Settings?.iSO9001ProjectType == 'ISO9001UseBFP' || ctx.value.iSO9001Settings?.iSO9001ProjectType == 'ISO9001UseSEF') &&
                    <OperationButton eoc={eocCreateIsoDocuments} size={"sm" as any} className=""></OperationButton>}
                  <SearchValueLine ctx={ctx6} findOptions={{
                    includeDefaultFilters: false,
                    queryName: DocumentQMEntity,
                    filterOptions: [{token: DocumentQMEntity.token(d => d.project), value: ctx.value}]
                  }} />
                    
                  </div>
                </div>}
            />
            <SearchControl
              create={false}
              findOptions={{
                queryName: ISOReportEntity,
                filterOptions: [
                  { token: ISOReportEntity.token(a => a.project), value: ctx.value },
                ],
              }}
            />
          </div>
        </Tab>

        {!ctx.value.isNew &&
          <Tab eventKey="tfsIntegration" title={<span> {ctx.value.syncIntegration && <SyncTypeIcon syncType={ctx.value.syncIntegration.synchronizationType} />}&nbsp; {ctx.niceName(a => a.syncIntegration)} </span>}>
            <EntityDetail ctx={ctx4.subCtx(p => p.syncIntegration)} onChange={() => forceUpdate()}
              getComponent={ectx => <SyncIntegration ctx={ectx} onRefresh={() => setRefressCount(n => n + 1)} refreshCount={rc} onForceUpdate={() => forceUpdate()} />} />
          </Tab>
        }

        {!ctx.value.isNew &&
          <Tab eventKey="confluenceIntegration" title={<span> {ctx.value.pushConfluence && <SyncTypeIcon syncType={'Confluence'} />}&nbsp; {ctx.niceName(a => a.pushConfluence)} </span>}>
            <EntityDetail ctx={ctx4.subCtx(p => p.pushConfluence)}
              getComponent={ectx => <PushConfluence ctx={ectx} />} />
          </Tab>
        }

        {!ctx.value.isNew && OrderEntity.tryTypeInfo() &&
          <Tab eventKey="risk" title={<span>{ProjectEntity.nicePropertyName(p => p.riskManagement)} {ctx4.value.riskManagement && <SearchValue ctx={ctx} findOptions={{
            queryName: ProjectRiskEntity,
            filterOptions: [
              { token: ProjectRiskEntity.token(a => a.project), value: ctx.value },
            ],
          }} />}</span>}>
            <EntityDetail ctx={ctx4.subCtx(p => p.riskManagement)} avoidFieldSet onChange={forceUpdate} getComponent={(rctx: TypeContext<RiskManagementEmbedded>) => {

              return (
                <div>
                  <div className="row">
                    <div className="col-sm-6">
                      <EntityLine ctx={rctx.subCtx(a => a.riskManager)} />
                      <ValueLine ctx={rctx.subCtx(a => a.projectOverallValue)} />
                    </div>
                    <div className="col-sm-6">
                      <EntityLine ctx={rctx.subCtx(a => a.riskCategoryTable)} mandatory />
                      <EntityLine ctx={rctx.subCtx(a => a.chanceCategoryTable)} mandatory />
                    </div>
                  </div>
                  <SearchControl
                    ctx={ctx}
                    create={false}
                    findOptions={{
                      queryName: ProjectRiskEntity,
                      filterOptions: [
                        { token: ProjectRiskEntity.token(a => a.project), value: ctx.value },
                      ],
                    }}
                  />
                </div>
              );

            }} />

          </Tab>
        }

        {!ctx.value.isNew && hasStakeholderAccess &&
          <Tab eventKey="stakeholder" title={<span>{ProjectEntity.nicePropertyName(p => p.stakeholderStrategies)} {ctx4.value.stakeholderStrategies && <SearchValue ctx={ctx} findOptions={{
            queryName: StakeholderEntity,
            filterOptions: [
              { token: StakeholderEntity.token(a => a.project), value: ctx.value },
            ],
          }} />}</span>}>
            <EntityDetail ctx={ctx4.subCtx(p => p.stakeholderStrategies)} avoidFieldSet onChange={forceUpdate} getComponent={(rctx: TypeContext<StakeholderStrategyEmbedded>) => {
              return (
                <div>
                  <ValueLine ctx={rctx.subCtx(a => a.observed)} />
                  <ValueLine ctx={rctx.subCtx(a => a.satisfied)} />
                  <ValueLine ctx={rctx.subCtx(a => a.informed)} />
                  <ValueLine ctx={rctx.subCtx(a => a.closelyManaged)} />

                  <SearchControl
                    create={false}
                    findOptions={{
                      queryName: StakeholderEntity,
                      filterOptions: [
                        { token: StakeholderEntity.token(a => a.project), value: ctx.value },
                      ],
                    }}
                  />
                </div>
              );

            }} />

          </Tab>
        }

        {!ctx.value.isNew &&
          <Tab eventKey="emailTemplates" title={ProjectEntity.nicePropertyName(p => p.emailTemplate)} >
            <EntityDetail ctx={ctx4.subCtx(p => p.emailTemplate)} avoidFieldSet getComponent={(rctx: TypeContext<ProjectEmailTemplateEmbedded>) => {
              return (
                <div>
                  <EntityLine ctx={rctx.subCtx(a => a.meetingProtocolInternalEmailTemplate)}
                    findOptions={{
                      queryName: EmailTemplateEntity,
                      filterOptions: [{ token: EmailTemplateEntity.token(et => et.entity.query.key), value: "MeetingProtocol" }]
                    }}

                    create={true}
                    onCreate={async () => {
                      var models = await Finder.fetchEntities({
                        queryName: EmailModelEntity,
                        filterOptions: [{ token: EmailModelEntity.token(em => em.fullClassName), value: "Agile360.Logic.ProMT.MeetingProtocolEmailModel" }]
                      });

                      var queries = await Finder.fetchEntities({
                        queryName: QueryEntity,
                        filterOptions: [{ token: QueryEntity.token(q => q.key), value: "MeetingProtocol" }]
                      });

                      return Promise.resolve(EmailTemplateEntity.New({
                        name: `Meeting Protocol Internal Email Template for ${ctx.value.name}`,
                        model: models.first(),
                        query: queries.first(),
                        disableAuthorization: true,
                        messageFormat: 'HtmlSimple',
                        editableMessage: true,
                        messages: [newMListElement(EmailTemplateMessageEmbedded.New({ cultureInfo: defaultCulture! }))]
                      }))
                    }}

                    getComponent={(etctx: TypeContext<EmailTemplateEntity>) => <SimpleEmailTemplate ctx={etctx} />} />
                  <EntityLine ctx={rctx.subCtx(a => a.meetingProtocolExternalEmailTemplate)}
                    findOptions={{
                      queryName: EmailTemplateEntity,
                      filterOptions: [{ token: EmailTemplateEntity.token(et => et.entity.query.key), value: "MeetingProtocol" }]
                    }}

                    create={true}
                    onCreate={async () => {
                      var models = await Finder.fetchEntities({
                        queryName: EmailModelEntity,
                        filterOptions: [{ token: EmailModelEntity.token(em => em.fullClassName), value: "Agile360.Logic.ProMT.MeetingProtocolEmailModel" }]
                      });

                      var queries = await Finder.fetchEntities({
                        queryName: QueryEntity,
                        filterOptions: [{ token: QueryEntity.token(q => q.key), value: "MeetingProtocol" }]
                      });

                      return Promise.resolve(EmailTemplateEntity.New({
                        name: `Meeting Protocol External Email Template for ${ctx.value.name}`,
                        model: models.first(),
                        query: queries.first(),
                        disableAuthorization: true,
                        messageFormat: 'HtmlSimple',
                        editableMessage: true,
                        messages: [newMListElement(EmailTemplateMessageEmbedded.New({ cultureInfo: defaultCulture! }))]
                      }))
                    }}

                    getComponent={(etctx: TypeContext<EmailTemplateEntity>) => <SimpleEmailTemplate ctx={etctx} />} />
                  <EntityLine ctx={rctx.subCtx(a => a.statusReportEmailTemplate)}
                    findOptions={{
                      queryName: EmailTemplateEntity,
                      filterOptions: [{ token: EmailTemplateEntity.token(et => et.entity.query.key), value: "ProjectStatusReport" }]
                    }}
                    create={true}
                    onCreate={async () => {
                      var models = await Finder.fetchEntities({
                        queryName: EmailModelEntity,
                        filterOptions: [{ token: EmailModelEntity.token(em => em.fullClassName), value: "Agile360.Logic.ProMT.ProjectStatusReportEmailModel" }]
                      });

                      var queries = await Finder.fetchEntities({
                        queryName: QueryEntity,
                        filterOptions: [{ token: QueryEntity.token(q => q.key), value: "ProjectStatusReport" }]
                      });

                      return Promise.resolve(EmailTemplateEntity.New({
                        name: `Status Report Email Template for ${ctx.value.name}`,
                        model: models.first(),
                        query: queries.first(),
                        disableAuthorization: true,
                        messageFormat: 'HtmlSimple',
                        editableMessage: true,
                        messages: [newMListElement(EmailTemplateMessageEmbedded.New({ cultureInfo: defaultCulture }))]
                      }))
                    }}
                    getComponent={(etctx: TypeContext<EmailTemplateEntity>) => <SimpleEmailTemplate ctx={etctx} />} />
                  <EntityLine ctx={rctx.subCtx(a => a.communicationLetterEmailTemplate)}
                    findOptions={{
                      queryName: EmailTemplateEntity,
                      filterOptions: [{ token: EmailTemplateEntity.token(et => et.entity.query.key), value: "CommunicationLetter" }]
                    }}
                    create={true}
                    onCreate={async () => {
                      var models = await Finder.fetchEntities({
                        queryName: EmailModelEntity,
                        filterOptions: [{ token: EmailModelEntity.token(em => em.fullClassName), value: "Agile360.Logic.ProMT.CommunicationLetterEmailModel" }]
                      });

                      var queries = await Finder.fetchEntities({
                        queryName: QueryEntity,
                        filterOptions: [{ token: QueryEntity.token(q => q.key), value: "CommunicationLetter" }]
                      });

                      return Promise.resolve(EmailTemplateEntity.New({
                        name: `Communication Letter Template for ${ctx.value.name}`,
                        model: models.first(),
                        query: queries.first(),
                        disableAuthorization: true,
                        messageFormat: 'HtmlSimple',
                        editableMessage: true,
                        messages: [newMListElement(EmailTemplateMessageEmbedded.New({ cultureInfo: defaultCulture }))]
                      }))
                    }}
                    getComponent={(etctx: TypeContext<EmailTemplateEntity>) => <SimpleEmailTemplate ctx={etctx} />} />
                </div>
              );
            }} />
          </Tab>
        }

      </Tabs>
    </div>
  );
}



interface ProgressModalProps extends IModalProps<boolean | undefined> {
  project: Lite<ProjectEntity>;
  closeRef?: React.RefObject<{ close: () => void }>;
}

export function ProgressModal(p: ProgressModalProps) {

  const [show, setShow] = React.useState(true);
  const answerRef = React.useRef<boolean | undefined>(undefined);

  const tick = useInterval(200, 1, a => a + 1);

  const state = useAPI(() => WorkingClient.API.getSyncState(p.project.id!).then(ss => ss ?? null), [tick], { avoidReset: true });

  React.useImperativeHandle(p.closeRef, () => ({
    close: () => setShow(false)
  }), []);

  React.useEffect(() => {
    if (state === null && p.closeRef == null) {
      setShow(false);
    }
  }, [state])

  function handleOnExited() {
    p.onExited!(answerRef.current);
  }

  function handleCancelClick() {
    WorkingClient.API.cancelSync(p.project.id!);
  }

  return (
    <Modal show={show} className="message-modal" onExited={handleOnExited}>
      <div className="modal-header">
        <h5 className="modal-title">Synchronizing {getToString(p.project)} with TFS</h5>
      </div>
      <div className="modal-body">
        {state && <ProgressBar value={state.taskCount <= 0 ? null : state.taskPos! / state.taskCount!}
          color="primary"
          striped={state.taskCount <= 0}
          animated={state.taskCount <= 0}
          message={state.taskCount <= 0 ? null : `${state.taskPos!} / ${state.taskCount!}`}
        />}
        {state && <div style={{ textAlign: "center" }}>{state.lastAction}</div>}
      </div>
      <div className="modal-footer">
        <button className="btn btn-warning sf-close-button" onClick={handleCancelClick}>
          {JavascriptMessage.cancel.niceToString()}
        </button>
      </div>
    </Modal>
  );
}

ProgressModal.show = (project: Lite<ProjectEntity>, closeRef?: React.RefObject<{ close: () => void }>): Promise<boolean | undefined> => {
  return openModal<boolean | undefined>(<ProgressModal project={project} closeRef={closeRef} />);
};

