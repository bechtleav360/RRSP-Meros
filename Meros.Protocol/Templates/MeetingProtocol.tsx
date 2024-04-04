import * as React from 'react'
import { DateTime } from 'luxon'
import { AutoLine, EntityLine, EntityCombo, TypeContext, EntityTable, TextBoxLine, CheckboxLine, NumberLine } from '@framework/Lines'
import { EntityLink } from '@framework/Search';
import { CorruptMixin, getMixin, getToString, is, JavascriptMessage, Lite, liteKey, newMListElement, OperationMessage, toLite, toMList } from '@framework/Signum.Entities';
import { Navigator } from '@framework/Navigator';
import { Finder } from '@framework/Finder';
import { Operations } from '@framework/Operations';
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks';
import { AgendaPointEmbedded, ParticipantEmbedded, MeetingProtocolEntity, ProtocolMessage, ProtocolPointDecisionEntity, ProtocolPointEntity, ProtocolPointState, ProtocolPointTypeEntity, ProtocolExcelImportModel, MeetingProtocolOperation, ProjectProtocolMixin, ProtocolModel, ProtocolPointOperation, ProtocolPointMoveModel } from '../Meros.Protocol';
import { MultiFileLine } from '@extensions/Signum.Files/Files';
import { EntityTableColumn, EntityTableController } from '@framework/Lines/EntityTable';
import { ProtocolClient, HTMLEditorHelp } from '../ProtocolClient';
import { GraphExplorer, newLite } from '@framework/Reflection';
import { assignServerChanges } from '@framework/EntityAssigner';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import MessageModal from '@framework/Modals/MessageModal';
import { classes } from '@framework/Globals';
import { Followers } from './ProtocolPoint';
import { FileLine } from '@extensions/Signum.Files/Files';
import { HtmlEditorController } from '@extensions/Signum.HtmlEditor/HtmlEditor';
import { getDefaultKeyBinding } from 'draft-js';
import { AzureADClient } from '@extensions/Signum.Authorization.ActiveDirectory/Azure/AzureADClient';
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine';
import { ExternalProjectMemberEntity, ProjectEntity, ProjectMemberEntity } from '../../Meros.Project/Meros.Project';
import { CustomerEntity } from '../../Meros.Project/Customers/Meros.Project.Customers';
import ProjectMemberLine from '../../Meros.Project/Templates/ProjectMemberLine';
import OutlookEventSelectorModal from './OutlookEventSelectorModal';
import { KeyNames } from '@framework/Components';
import { DecryptCtx, LockedContent } from '../../Meros.Project/Cryptography';
import { UserEntity } from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization';
import * as AppContext from '@framework/AppContext'
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../Framework/Signum/React/useSignalR';
import { HubConnectionState } from '@microsoft/signalr'
import { SmallProfilePhoto } from '../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto';


export default function MeetingProtocol(p: { ctx: TypeContext<MeetingProtocolEntity>, initiallyFocused?: Lite<ProtocolPointEntity> }) {
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });

  const htmlController = React.useRef<HtmlEditorController | undefined>(undefined);

  const forceUpdate = useForceUpdate();
  var responsibles = p.ctx.value.participants.map(a => a.element.member).notNull().map(m => toLite(m, false, m.abbreviation || undefined)).distinctBy(a => liteKey(a));

  var allParticipants = React.useMemo(() => newLite(ExternalProjectMemberEntity, -999, ProtocolMessage.AllParticipants.niceToString()), []);

  var implicitExternalProjectMembers = useAPI(() => {
    return Finder.fetchEntities({
      queryName: ExternalProjectMemberEntity,
      filterOptions: [
        { token: ExternalProjectMemberEntity.token(e => e.project), value: p.ctx.value.project },
        { token: ExternalProjectMemberEntity.token(e => e.entity.implicitlyAddedAsParticipant), value: true },
      ],
    }).then(epm => epm.notNull().map(m => toLite(m, false, m.abbreviation || undefined)));
  }, []);

  if (implicitExternalProjectMembers && implicitExternalProjectMembers.length > 0)
    responsibles.push(...implicitExternalProjectMembers);
  var decision = Finder.useFetchAllLite(ProtocolPointDecisionEntity);

  var projectSetting = Finder.useInDBMany(ctx.value.project, {
    pushConfluence: ProjectEntity.token(p => p.entity).mixin(ProjectProtocolMixin).append(p => p.pushConfluence),
    isEncrypted: ProjectEntity.token(p => p.entity.enableEncryption)
  }, [ctx.value.project]);

  var types = useAPI(() => Navigator.API.fetchAll(ProtocolPointTypeEntity), []);
  const scrolledRef = React.useRef(false);

  const [model, setModel] = React.useState<ProtocolModel | undefined>(undefined);

  const user = toLite(AppContext.currentUser! as UserEntity);
  const hubKey = liteKey(toLite(ctx.value, ctx.value.isNew));
  const conn = useSignalRConnection("/api/protocolhub");
  const [newNodeSaved, setNewNodeSaved] = React.useState(false);
  const [connections, reloadConnections] = useAPIWithReload(() => conn && conn.state == HubConnectionState.Connected ?
    conn?.invoke<ProtocolClient.ProtocolConnection[]>("GetConnections", hubKey) : null, [conn?.state, hubKey], { avoidReset: true });

  const [protocolPoints, reloadProtocolPoints] = useAPIWithReload((signal, oldData?: ProtocolPointEntity[]) => ctx.value.isNew || types == null ? Promise.resolve([]) : Finder.fetchEntities({
    queryName: ProtocolPointEntity,
    filterOptions: [{ token: ProtocolPointEntity.token(pp => pp.meetingProtocol), value: p.ctx.value }],
    orderOptions: [
      { token: ProtocolPointEntity.token(pp => pp.entity.agendaIndex), orderType: 'Ascending' },
      { token: ProtocolPointEntity.token(pp => pp.entity.subIndex), orderType: 'Ascending' }
    ]
  }).then(list => {
    var prevNewNode = oldData?.singleOrNull(g => Boolean(g.isNew));
    var newNode = prevNewNode && !newNodeSaved ? prevNewNode : ProtocolPointEntity.New({
      meetingProtocol: toLite(ctx.value),
      project: ctx.value.project,
      pointType: toLite(ctx.value.type),
      date: ctx.value.date,
      agendaIndex: list?.lastOrNull()?.agendaIndex ?? ctx.value.agenda.firstOrNull()?.element.index,
      type: types?.filter(a => a.isDefault).firstOrNull()!,
      state: "Open",
    });
    newNode.subIndex = (list.filter(l => l.agendaIndex == newNode.agendaIndex).lastOrNull()?.subIndex ?? 0) + 1;
    var oldItem = oldData?.singleOrNull(c => !c.isNew && GraphExplorer.hasChanges(c));
    var newItem = list.singleOrNull(d => d.id == oldItem?.id);
    if (oldItem && newItem) {
      newItem.decision = oldItem.decision;
      newItem.responsible = oldItem.responsible;
      newItem.isAll = oldItem.isAll;
      newItem.description = oldItem.description;
      newItem.type = oldItem.type;
      newItem.deadline = oldItem.deadline;
      newItem.doneOn = oldItem.doneOn;
      newItem.priority = oldItem.priority;
      newItem.print = oldItem.print;
      newItem.state = oldItem.state;
      newItem.previous = oldItem.previous;
      newItem.confluence = oldItem.confluence;
    }
    setNewNodeSaved(false);
    list.push(newNode);
    return list;
  }), [p.ctx.value, types], { avoidReset: true });

  useSignalRGroup(conn, {
    enterGroup: co => co.send("EnterEntity", hubKey, user),
    exitGroup: co => co.send("ExitEntity", hubKey),
    deps: [ctx.value.isNew]
  });

  useSignalRCallback(conn, "ReloadEntities", () => reloadProtocolPoints(), []);

  useSignalRCallback(conn, "UsersChanged", () => reloadConnections(), []);

  React.useEffect(() => {
    setModel(ProtocolModel.New({ protocolPoints: protocolPoints?.map(pp => newMListElement(pp)) ?? [] }));
  }, [protocolPoints]);

  const tableRef = React.useRef<EntityTableController<ProtocolPointEntity, unknown>>(null);

  const [focused, setFocused] = React.useState<Lite<ProtocolPointEntity> | undefined>(undefined);

  if (protocolPoints === undefined || model === undefined || connections === undefined)
    return JavascriptMessage.loading.niceToString();

  var ctx3 = ctx.subCtx({ labelColumns: 3 });
  var ctx6 = ctx.subCtx({ labelColumns: 3 });

  var modelCtx = TypeContext.root(model).subCtx({ formGroupStyle: 'Basic' });

  function handleFocus(node: ProtocolPointEntity) {
    if (!focused) {
      setFocused(toLite(node, node.isNew));
      conn?.send("SetFocus", hubKey, node.id?.toString() ?? "New");
      return;
    }

    if (is(focused, node))
      return;

    if (focused.id == null) {
      setFocused(toLite(node, node.isNew));
      conn?.send("SetFocus", hubKey, node.id?.toString() ?? "New");
      return;
    }

    var fn = protocolPoints?.singleOrNull(n => is(n, focused));

    if (fn != null && GraphExplorer.hasChanges(fn) && fn.description != null && fn.agendaIndex) {
      Operations.API.executeEntity(fn, ProtocolPointOperation.Save).then(g => {
        setFocused(toLite(node, node.isNew));
        var index = protocolPoints?.findIndex(n => n.id == fn!.id);
        if (index === undefined || index == -1)
          throw "Saved node not found : " + fn!.id;

        protocolPoints![index] = g.entity;
        setModel(ProtocolModel.New({ protocolPoints: protocolPoints!.map(pp => newMListElement(pp)) ?? [] }));
        conn?.send("SetFocus", hubKey, node.id?.toString() ?? "New");
      });
    } else {
      setFocused(toLite(node, node.isNew));
      conn?.send("SetFocus", hubKey, node.id?.toString() ?? "New");
    }
  }


  function handleSave(node: ProtocolPointEntity) {
    if (node.isNew)
      setNewNodeSaved(true);

    if (node.isNew || GraphExplorer.hasChanges(node)) {
      Operations.API.executeEntity(node, ProtocolPointOperation.Save).then(g => reloadProtocolPoints());
    }
  }

  async function handleFindProtocols() {
    const lites = await Finder.findMany<ProtocolPointEntity>({
      queryName: ProtocolPointEntity,
      includeDefaultFilters: false,
      filterOptions: [
        { token: ProtocolPointEntity.token(a => a.project), value: ctx.value.project },
        { token: ProtocolPointEntity.token(a => a.date), operation: "LessThanOrEqual", value: ctx.value.date },
        ctx.value.isNew ? null : { token: ProtocolPointEntity.token(a => a.meetingProtocol), operation: "DistinctTo", value: ctx.value },
        ...ProtocolClient.getProtocolPointDefaultFilters(false),
        {
          groupOperation: "And", pinned: { active: "Checkbox_Checked", label: ProtocolMessage.ShowOnlyActive.niceToString(), row: 1, column: 2 },
          filters: [
            { token: ProtocolPointEntity.token(a => a.state), operation: "DistinctTo", value: ProtocolPointState.value("Done") },
            { token: ProtocolPointEntity.token(a => a.entity).expression<ProtocolPointEntity[]>("Following").count(), operation: "EqualTo", value: 0 },
          ]
        }
      ]
    });

    if (lites == null)
      return undefined;

    const notInclude = new Set<string>();

    const result: ProtocolPointEntity[] = [];

    for (const lite of lites) { //Promise.all replaced to avoid asking for same Agenda item twice

      var pp = await Navigator.API.fetch(lite);

      var newPP = ProtocolPointEntity.New({
        decision: pp.decision,
        responsible: pp.responsible,
        description: pp.description,
        type: pp.type,
        deadline: pp.deadline,
        doneOn: pp.doneOn,
        state: pp.state,
        priority: pp.priority,
        previous: lite,
      });
      result.push(newPP);

      if (pp.meetingProtocol != null) {
        var agendaDescription = await Finder.inDB<string>(pp, "AgendaDescription");

        if (agendaDescription == null)
          newPP.agendaIndex = null!;
        else {

          var mleAP = ctx.value.agenda.firstOrNull(a => a.element.description == agendaDescription);

          if (mleAP) {
            newPP.agendaIndex = mleAP.element.index;;
          }
          else {
            const ans = notInclude.has(agendaDescription) ? "no" :
              await MessageModal.show({
                title: ProtocolMessage.ExpandAgenda.niceToString(),
                message: <div>
                  <p>{ProtocolMessage.DoYouWantToIncludeTheAgendaItemToo.niceToString()}</p>
                  <p><code>{agendaDescription}</code></p>
                </div>,
                buttons: "yes_no",
              });

            if (ans == "yes") {
              var newIndex = (ctx.value.agenda.max(a => a.element.index) ?? 0) + 1;

              ctx.value.agenda.push(newMListElement(AgendaPointEmbedded.New({ description: agendaDescription!, index: newIndex })));
              ctx.value.modified = true;
              newPP.agendaIndex = newIndex;
            } else {
              notInclude.add(agendaDescription);
              newPP.agendaIndex = null!;
            }
          }
        }
      }

    }

    return result;
  }

  async function handleImportExcel() {
    var model = await Navigator.view(ProtocolExcelImportModel.New({ project: ctx.value.project, type: ctx.value.type }));
    if (model == undefined)
      return;

    Operations.API.executeEntity(ctx.value, MeetingProtocolOperation.ImportFromExcel, model).then(pr => {
      ctx.frame?.onReload(pr);
      reloadProtocolPoints();
    });
  }

  function isReadOnly(entity: ProtocolPointEntity) {
    var focusedUsers = connections?.filter(c => entity.isNew ? c.focusedId == "New" : c.focusedId == entity.id!.toString());
    return !entity.isNew && connections?.some(c => c.focusedId == entity.id?.toString() && !is(c.user, user)) ? true : undefined;
  }

  function FocusedUser(entity: ProtocolPointEntity) {
    var focusedUsers = connections?.filter(c => entity.isNew ? c.focusedId == "New" : c.focusedId == entity.id!.toString());
    return focusedUsers && focusedUsers.length > 0 && <div className='d-flex' > {focusedUsers.map(u => <SmallProfilePhoto className='me-1' key={u.user.id} user={u.user} />)} </div>;
  }

  return (
    <div>
      <div className="row">
        <div className="col-sm-6 d-flex align-items-center">
          <h2>{ProtocolMessage.ProtocolDetails.niceToString()}</h2>
        {/*  <button className="btn btn-xs btn-outline-secondary ms-3" style={{ height: 20, border: 0 }} disabled={ctx.value.isNew} onClick={handleImportExcel}><FontAwesomeIcon icon="file-excel" className="me-1" />{ProtocolMessage.Import.niceToString()}</button>*/}
        {/*  <button className="btn btn-xs btn-outline-secondary ms-3" style={{ height: 20, border: 0 }} onClick={e => { e.preventDefault(); ProtocolClient.API.downloadExcelTemplate(); }}><FontAwesomeIcon icon="file-download" className="me-1" />{ProtocolMessage.DownloadTemplate.niceToString()}</button>*/}
        </div>
      </div>
      <div className="row">
        <div className="col-sm-4">
          <EntityLine ctx={ctx3.subCtx(w => w.project)} readOnly />
          <div className="row">
            <div className="col-sm-8">
              <EntityCombo ctx={ctx3.subCtx(w => w.type)} readOnly />
            </div>
            <div className="col-sm-4">
              <AutoLine ctx={ctx3.subCtx(w => w.index)} readOnly hideIfNull />
            </div>
          </div>

          <TextBoxLine ctx={ctx3.subCtx(w => w.title)}

            extraButtons={() => AzureADClient.getMsalAccount() != null && <button className="btn" onClick={async () => {

              var event = await OutlookEventSelectorModal.selectEvent({ date: DateTime.now() });
              if (event == null)
                return;

              ctx.value.title = event.subject;
              ctx.value.date = DateTime.fromISO(event.start).toISODate()!;
              ctx.value.startTime = DateTime.fromISO(event.start).toFormat("HH:mm:ss");
              ctx.value.endTime = DateTime.fromISO(event.end).toFormat("HH:mm:ss");
              var internalAttendies = await Finder.fetchEntities({
                queryName: ProjectMemberEntity,
                filterOptions: [
                  { token: ProjectMemberEntity.token(e => e.entity.project), value: ctx.value.project },
                  {
                    token: ProjectMemberEntity.token(e => e.entity),
                    operation: "IsNotIn",
                    value: ctx.value.participants.filter(p => ProjectMemberEntity.isInstance(p.element.member)).map(p => toLite(p.element.member))
                  },
                  { token: ProjectMemberEntity.token(e => e.entity.user.entity?.email), operation: "IsIn", value: event.attendees.map(a => a.emailAddress) },
                ],
              });
              if (internalAttendies) {
                internalAttendies.forEach(a => ctx.value.participants.push(newMListElement<ParticipantEmbedded>(ParticipantEmbedded.New({ member: a, state: 'Present' }))));
              }
              var externalAttendies = await Finder.fetchEntities({
                queryName: ExternalProjectMemberEntity,
                filterOptions: [
                  { token: ProjectMemberEntity.token(e => e.entity.project), value: ctx.value.project },
                  {
                    token: ProjectMemberEntity.token(e => e.entity),
                    operation: "IsNotIn",
                    value: ctx.value.participants.filter(p => ExternalProjectMemberEntity.isInstance(p.element.member)).map(p => toLite(p.element.member))
                  },
                  { token: ExternalProjectMemberEntity.token(e => e.entity.email), operation: "IsIn", value: event.attendees.map(a => a.emailAddress) },
                ],
              });
              if (externalAttendies) {
                externalAttendies.forEach(a => ctx.value.participants.push(newMListElement<ParticipantEmbedded>(ParticipantEmbedded.New({ member: a, state: 'Present' }))));
              }
              ctx.value.modified = true;
              forceUpdate();
            }}>{<FontAwesomeIcon icon='cloud' color="#0071ca" title={ProtocolMessage.ImportFromOutlookEvent.niceToString()} />} </button>}
          />

          <CheckboxLine ctx={ctx3.subCtx(w => w.isConfidential)} inlineCheckbox="block" />

        </div>
        <div className="col-sm-3">

          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctx6.subCtx(w => w.date)} />
            </div>
            <div className="col-sm-6">
              <AutoLine ctx={ctx6.subCtx(w => w.version)} />
            </div>
          </div>


          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctx6.subCtx(w => w.startTime)} />
            </div>
            <div className="col-sm-6">
              <AutoLine ctx={ctx6.subCtx(w => w.endTime)} />
            </div>
          </div>

          <EntityCombo ctx={ctx3.subCtx(w => w.customer)} findOptions={{
            queryName: CustomerEntity,
            filterOptions: [{ token: CustomerEntity.token(a => a.entity).expression<ProjectEntity[]>("Projects").any(), value: ctx.value.project }]
          }} />

        </div>
        <div className="col-sm-4">
          <MultiFileLine ctx={ctx.subCtx(w => w.attachments)} formGroupStyle="Basic" />
          <FileLine ctx={ctx.subCtx(w => w.generatedFile)} readOnly hideIfNull />
        </div>
      </div>

      <EntityTable ctx={ctx.subCtx(p => p.participants)} columns={[
        {
          property: p => p.member,
          template: (ectx, row) => <ProjectMemberLine ctx={ectx.subCtx(p => p.member)} project={ctx.value.project}
            onChange={() => {
              Finder.getResultTable({
                queryName: MeetingProtocolEntity,
                columnOptions: [{ token: MeetingProtocolEntity.token(a => a.entity.participants).element().append(a => a.position) }],
                columnOptionsMode: "ReplaceAll",
                filterOptions: [{ token: MeetingProtocolEntity.token(a => a.entity.participants).element().append(a => a.member), value: ectx.value.member }],
                orderOptions: [{ token: MeetingProtocolEntity.token(a => a.entity.creationDate), orderType: "Descending" }],
                pagination: { mode: "Firsts", elementsPerPage: 1 }
              }).then(rt => {
                ectx.value.position = rt.rows[0]?.columns[0];
                ectx.value.modified = true;
                forceUpdate();
              });
              forceUpdate();
            }}
          />,
          headerHtmlAttributes: { style: { width: "30%" } },
        },
        {
          header: ProjectMemberEntity.nicePropertyName(a => a.abbreviation),
          template: (ectx) => ProjectMemberEntity.isInstance(ectx.value.member) ? <AutoLine ctx={ectx.subCtx(p => p.member).cast(ProjectMemberEntity).subCtx(a => a.abbreviation)} readOnly /> :
            ExternalProjectMemberEntity.isInstance(ectx.value.member) ? <AutoLine ctx={ectx.subCtx(p => p.member).cast(ExternalProjectMemberEntity).subCtx(a => a.abbreviation)} readOnly /> : null,
          headerHtmlAttributes: { style: { width: "8%" } },
        },
        {
          property: p => p.position,
          template: (ectx) => <EntityLine ctx={ectx.subCtx(p => p.position)} readonlyAsPlainText />,
          headerHtmlAttributes: { style: { width: "20%" } },
        },
        {
          header: ProjectMemberEntity.nicePropertyName(a => a.company),
          template: (ectx) =>
            ProjectMemberEntity.isInstance(ectx.value.member) ? <EntityLine ctx={ectx.subCtx(p => p.member).cast(ProjectMemberEntity).subCtx(a => a.company)} readOnly /> :
              ExternalProjectMemberEntity.isInstance(ectx.value.member) ? <EntityLine ctx={ectx.subCtx(p => p.member).cast(ExternalProjectMemberEntity).subCtx(a => a.company)} readOnly /> : null,
          headerHtmlAttributes: { style: { width: "16%" } },
        },
        {
          property: p => p.state,
        },
      ]}
        onCreate={() => Promise.resolve(ParticipantEmbedded.New({ state: 'Present' }))}
      />

      <EntityTable ctx={ctx.subCtx(p => p.agenda)}
        onCreate={() => Promise.resolve(AgendaPointEmbedded.New({ index: (ctx.value.agenda.lastOrNull()?.element.index ?? 0) + 1 }))}
        createOnBlurLastRow
        onChange={forceUpdate}
        columns={[
          {
            property: p => p.index,
            header: <span>{ctx.niceName(a => a.agenda[0].element.index)}
              {ctx.value.agenda.some((ap, i) => ap.element.index != (i + 1)) &&
                <button className={classes("btn btn-sm btn-outline-warning ms-2")}
                  onClick={e => {
                    e.preventDefault();
                    Operations.API.executeEntity(ctx.value, MeetingProtocolOperation.FixIndexes).then(pr => {
                      ctx.frame?.onReload(pr);
                      reloadProtocolPoints();
                    });
                  }}
                  title={ProtocolMessage.FixIndexes.niceToString()}>
                  {<FontAwesomeIcon icon={"wrench"} />}
                </button>
              }
            </span>,
            template: (ectx) => <NumberLine ctx={ectx.subCtx(p => p.index)} onChange={forceUpdate}
              valueHtmlAttributes={{ className: protocolPoints.some(a => a.agendaIndex == ectx.value.index) ? "text-success fw-bold" : "text-muted" }}
            />,
            headerHtmlAttributes: { style: { minWidth: "100px" } },
          },
          {
            property: p => p.description,
            template: (ectx, row) => projectSetting === undefined || ctx.value.project == null ? undefined : <DecryptCtx
              ctx={ectx.subCtx(t => t.description)}
              project={ctx.value.project}
            >
              {opt => {
                if (opt.isLoading)
                  return <div>{JavascriptMessage.loading.niceToString()}</div>;

                return (
                  <div className="d-flex form-group form-group-sm align-items-baseline">
                    {opt.isEncryped && <LockedContent project={ctx.value.project} unlocked={opt.ctx !== undefined} />}
                    {opt.ctx && <HtmlEditorLine
                      onEditorFocus={(e, ref) => htmlController.current = ref}
                      onEditorBlur={(e, ref) => htmlController.current = undefined}
                      ctx={opt.ctx}
                      htmlAttributes={{ style: { width: "100%" } }}
                      small
                      readOnly={ectx.readOnly}
                      toolbarButtons={() => <div />}
                      spellCheck
                      mandatory={true}
                    />}
                  </div>
                );
              }}
            </DecryptCtx>,
            headerHtmlAttributes: { style: { width: "100%" } },
            header: <span>{ctx.niceName(a => a.agenda[0].element.description)} <HTMLEditorHelp /> </span>
          },
        ]}
      />

      <div className='d-flex'>{connections?.map((c, i) => <span className='me-1' key={i} style={{ opacity: c.focusedId ? 1 : 0.5 }}><SmallProfilePhoto user={c.user} /></span>)}</div>
      <EntityTable ref={tableRef} ctx={modelCtx.subCtx(p => p.protocolPoints, { formSize: "xs" })}
        find={!ctx.readOnly}
        onMove={(e, oldIndex, newIndex) => {
          Operations.API.executeEntity(protocolPoints[oldIndex], ProtocolPointOperation.Move, ProtocolPointMoveModel.New({ oldIndex: oldIndex, newIndex: newIndex.index }))
            .then(res => reloadProtocolPoints());
        }}
        onFindMany={handleFindProtocols}
        create={false}
        remove={item => !(item.isNew || isReadOnly(item))}
        move={item => !(item.isNew || isReadOnly(item))}
        onRemove={async (e: ProtocolPointEntity) => {
          var res = await handleProtocolPointRemove(e);
          if (!res)
            return Promise.resolve(false);

          var btn = await MessageModal.show({
            title: OperationMessage.Confirm.niceToString(),
            message: OperationMessage.PleaseConfirmYouWouldLikeToDelete0FromTheSystem.niceToString().formatHtml(<strong style={{ color: 'red' }}>{getToString(e)}</strong>),
            buttons: "yes_no",
            icon: "warning",
            style: "warning",
          });
          if (btn == 'yes') {
            Operations.API.deleteEntity(e, ProtocolPointOperation.Delete).then(() => {
              Operations.notifySuccess();
              reloadProtocolPoints();
            });
          }
          return Promise.resolve(true);
        }}
        onRowHtmlAttributes={(ctx: TypeContext<ProtocolPointEntity>) => ({
          onFocus: e => handleFocus(ctx.value),

          ref: is(p.initiallyFocused, ctx.value) ? (r: HTMLTableRowElement | null) => {
            if (r) {
              if (!scrolledRef.current) {
                setTimeout(() => {
                  r.scrollIntoView();
                  scrolledRef.current = true;
                }, 300);
              }
            }
          } : undefined,
          style: { backgroundColor: is(p.initiallyFocused, ctx.value) ? "lightyellow" : undefined },
        })}
        columns={[
          {
            property: p => p.decision,
            template: (ectx) => <div>
              <EntityCombo ctx={ectx.subCtx(p => p.decision)} data={decision ?? []} mandatory={ectx.value.print ? true : "warning"} readOnly={isReadOnly(ectx.value)} />
              <div className='d-flex justify-content-between'>
                {FocusedUser(ectx.value)}
                {ectx.value.isNew && <a href="#" style={{ float: 'right' }} onClick={e => {
                  e.preventDefault();
                  handleSave(ectx.value);
                }}><FontAwesomeIcon icon="check-circle" color='primary' size='2x' /></a>}
              </div>
            </div>,
            headerHtmlAttributes: { style: { width: "8%" } },
          },
          {
            property: p => p.responsible,
            template: (ectx) => <EntityCombo ctx={ectx.subCtx(p => p.responsible)} data={[...responsibles, allParticipants]} readOnly={isReadOnly(ectx.value)}
              mandatory={ectx.value.isAll ? false : ectx.value.print ? true : "warning"} toStringFromData
              onChange={() => {
                if (is(ectx.value.responsible, allParticipants))
                  ectx.value.responsible = null;

                ectx.value.isAll = ectx.value.responsible == null;
                ectx.value.modified = true;
                forceUpdate();
              }}
              overrideSelectedLite={() => ectx.value.isAll ? allParticipants : ectx.value.responsible}
            />,
            headerHtmlAttributes: { style: { width: "6%" } },
          },
          {
            header: <span>{ctx.niceName(a => a.agenda[0].element.index)}
              {modelCtx.value.protocolPoints?.some((pp, i, array) => i > 0 && array[i - 1].element.agendaIndex > pp.element.agendaIndex) &&
                <a href="#" className={classes("sf-line-button sf-find ms-2")}
                  onClick={e => {

                    e.preventDefault();
                    modelCtx.value.protocolPoints.sort((a, b) => a.element.agendaIndex - b.element.agendaIndex);
                    forceUpdate();
                  }}
                  title={ProtocolMessage.AutoSortByAgendaIndex.niceToString()}>
                  {<FontAwesomeIcon icon={"arrow-down-short-wide"} />}
                </a>
              }
            </span>,
            template: (ectx, row) =>
              <div>
                <div className="d-flex">
                  <NumberLine ctx={ectx.subCtx(p => p.agendaIndex)} formGroupHtmlAttributes={{ style: { flex: "1" } }} readOnly={isReadOnly(ectx.value)}
                    valueHtmlAttributes={{
                      className: !ctx.value.agenda.some(a => a.element.index == ectx.value.agendaIndex) ? "text-danger" : undefined
                    }}
                    onChange={() => handleSave(ectx.value)} />
                  <AutoLine ctx={ectx.subCtx(p => p.subIndex)} readOnly formGroupHtmlAttributes={{ style: { flex: "1" } }} />
                </div>
                {ectx.value.previous && <EntityLink lite={ectx.value.previous}>{ectx.niceName(a => a.previous)}</EntityLink>}
              </div>,
            headerHtmlAttributes: { style: { width: "5%" } },
          },
          {
            property: p => p.description,
            template: (ectx, row) => ctx.value.project && <DecryptCtx
              ctx={ectx.subCtx(t => t.description)}
              project={ctx.value.project}
              children={opt => {
                if (opt.isLoading)
                  return <>{JavascriptMessage.loading.niceToString()}</>;
                return (<div className="d-flex align-items-baseline">
                  {opt.isEncryped && <LockedContent project={ctx.value.project} unlocked={opt.ctx !== undefined} />}
                  {opt.ctx !== undefined && <HtmlEditorLine

                    onEditorFocus={(e, ref) => htmlController.current = ref}
                    onEditorBlur={(e, ref) => htmlController.current = undefined}
                    ctx={opt.ctx}
                    htmlAttributes={{ style: { width: "100%" } }}
                    small
                    readOnly={ectx.readOnly || isReadOnly(ectx.value)}
                    toolbarButtons={() => <div />}
                    spellCheck
                    mandatory={true}
                    initiallyFocused={(!ectx.value.description || is(p.initiallyFocused, ectx.value)) ? 300 : undefined}

                  //keyBindingFn={e => {
                  //  if (e.ctrlKey && e.key == KeyNames.enter) {
                  //    e.preventDefault();
                  //    tableRef.current!.createLastRow();
                  //    return "handled";
                  //  }

                  //  return getDefaultKeyBinding(e);
                  //}}
                  />}
                </div>);
              }} />,
            headerHtmlAttributes: { style: { width: "50%" } },
            header: <span>{ProtocolPointEntity.nicePropertyName(p => p.description)} <HTMLEditorHelp /> </span>
          },
          {
            property: p => p.type,
            template: (ectx, row) => <EntityCombo ctx={ectx.subCtx(p => p.type)} data={types?.map(t => toLite(t)) ?? []} onChange={() => row.forceUpdate()} readOnly={isReadOnly(ectx.value)} />,
            headerHtmlAttributes: { style: { width: "5%" } },
          },
          {
            header: "Prio",
            property: p => p.priority,
            template: (ectx) => <AutoLine ctx={ectx.subCtx(p => p.priority)} readOnly={isReadOnly(ectx.value)} />,
            headerHtmlAttributes: { style: { width: "3%" } },
          },
          {
            property: p => p.deadline,
            template: (ectx) => <AutoLine ctx={ectx.subCtx(p => p.deadline)} mandatory={ectx.value.type?.requiresDate ? "warning" : undefined} readOnly={isReadOnly(ectx.value)} />,
            headerHtmlAttributes: { style: { width: "8%" } },
          },
          {
            property: p => p.doneOn,
            template: (ectx) => <AutoLine ctx={ectx.subCtx(p => p.doneOn)} readOnly={isReadOnly(ectx.value)} />,
            headerHtmlAttributes: { style: { width: "8%" } },
          },
          {
            property: p => p.state,
            template: (ectx, row) => <div>
              <AutoLine ctx={ectx.subCtx(p => p.state)} readOnly={isReadOnly(ectx.value)}
                onChange={() => {
                  ectx.value.doneOn = ectx.value.state == "Done" ? DateTime.now().toISODate()! : null;
                  row.forceUpdate();
                }} />
              <Followers pp={ectx.value} />
            </div>,
            headerHtmlAttributes: { style: { width: "5%" } },
          },
          {
            property: p => p.print,
            header: <label style={{ whiteSpace: "nowrap" }} title={ProtocolPointEntity.nicePropertyName(p => p.print)}><input type="checkbox" checked={modelCtx.value.protocolPoints?.every(a => a.element.print)} className="form-check-input" onChange={() => {
              var checked = modelCtx.value.protocolPoints?.every(a => a.element.print);
              modelCtx.value.protocolPoints?.forEach(a => { a.element.print = !checked; a.element.modified = true; });
              forceUpdate();
            }} /> {ProtocolPointEntity.nicePropertyName(pp => pp.print).firstUpper()[0]} </label>,

            template: (ectx) => <AutoLine ctx={ectx.subCtx(p => p.print)} onChange={forceUpdate} readOnly={isReadOnly(ectx.value)} />,
            headerHtmlAttributes: { style: { width: "2%" } },
          },
          projectSetting?.pushConfluence ? {
            property: p => p.confluence,
            header: <label style={{ whiteSpace: "nowrap" }}><input type="checkbox" checked={modelCtx.value.protocolPoints?.every(a => a.element.confluence)} className="form-check-input" onChange={() => {
              var checked = modelCtx.value.protocolPoints?.every(a => a.element.confluence);
              modelCtx.value.protocolPoints?.forEach(a => { a.element.confluence = !checked; a.element.modified = true; });
              forceUpdate();
            }} /> {ProtocolPointEntity.nicePropertyName(pp => pp.confluence).firstUpper()[0]} </label>,
            template: (ectx) => <AutoLine ctx={ectx.subCtx(p => p.confluence)} readOnly={isReadOnly(ectx.value)} />,
            headerHtmlAttributes: { style: { width: "2%" } },
          } : undefined,
        ]}
      />
    </div>
  );
}

async function handleProtocolPointRemove(e: ProtocolPointEntity): Promise<boolean> {

  var followers = await Finder.fetchLites({
    queryName: ProtocolPointEntity,
    filterOptions: [
      { token: ProtocolPointEntity.token(e => e.entity.previous), value: e },
    ],
  });
  if (followers && followers.length > 0) {
    await MessageModal.showError(
      <div>
        {ProtocolMessage.TheProtocolPointCanNotBeRemovedBecauseItHasFollowers.niceToString()}
        <ul>
          {followers.map((a, i) => <li key={i}><EntityLink lite={a} /></li>)}
        </ul>
      </div>
      ,
      ProtocolMessage.ProtocolPointWithFollowers.niceToString());

    return false;
  }
  else
    return true;
}
