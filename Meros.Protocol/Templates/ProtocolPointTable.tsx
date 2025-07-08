import * as React from 'react'
import { DateTime } from 'luxon'
import { AutoLine, EntityCombo, TypeContext, EntityTable, NumberLine } from '@framework/Lines'
import { EntityLink } from '@framework/Search';
import { getToString, is, JavascriptMessage, Lite, liteKey, MListElement, ModelState, newMListElement, OperationMessage, toLite } from '@framework/Signum.Entities';
import { Navigator } from '@framework/Navigator';
import { Finder } from '@framework/Finder';
import { EntityOperationContext, Operations } from '@framework/Operations';
import { useAPI, useAPIWithReload, useForceUpdate, useVersion } from '@framework/Hooks';
import { AgendaPointEmbedded, MeetingProtocolEntity, ProtocolMessage, ProtocolPointDecisionEntity, ProtocolPointEntity, ProtocolPointState, ProtocolExcelImportModel, MeetingProtocolOperation, ProtocolModel, ProtocolPointOperation, ProtocolPointMoveModel, ProtocolPointTypeEntity, PushConfluenceEmbedded } from '../Meros.Protocol';
import { EntityTableColumn, EntityTableController, EntityTableRowHandle } from '@framework/Lines/EntityTable';
import { ProtocolClient, HTMLEditorHelp } from '../ProtocolClient';
import { GraphExplorer, MemberInfo, PropertyRoute, newLite } from '@framework/Reflection';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import MessageModal from '@framework/Modals/MessageModal';
import { DomUtils, classes } from '@framework/Globals';
import { Followers } from './ProtocolPoint';
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine';
import { KeyNames } from '@framework/Components';
import { DecryptCtx, LockedContent } from '../../Meros.Project/Cryptography';
import { UserEntity } from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization';
import * as AppContext from '@framework/AppContext'
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../Framework/Signum/React/useSignalR';
import { HubConnection, HubConnectionState } from '@microsoft/signalr'
import { SmallProfilePhoto } from '../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto';
import { ValidationError } from '../../../Framework/Signum/React/Services';
import { ExternalProjectMemberEntity, ProjectEntity } from '../../Meros.Project/Meros.Project';



export function ProtocolPointTable(p: {
  ctx: TypeContext<MeetingProtocolEntity>,
  hubConnection: HubConnection,
  model: ProtocolModel,
  meetingProtocol: MeetingProtocolEntity,
  isEncrypted: boolean,
  isReadOnly: boolean,
  confluence: PushConfluenceEmbedded | null,
  extraColumns?: EntityTableColumn<ProtocolPointEntity, unknown>[]
}): React.JSX.Element {
  const conn = p.hubConnection;
  const forceUpdate = useForceUpdate();

  var modelCtx = TypeContext.root(p.model).subCtx({ formGroupStyle: 'Basic', readOnly: p.ctx.readOnly });
  var decision = Finder.useFetchAllLite(ProtocolPointDecisionEntity);
  var types = useAPI(() => Navigator.API.fetchAll(ProtocolPointTypeEntity), []);
  var responsibles = p.meetingProtocol.participants.map(a => a.element.member).notNull().map(m => toLite(m, false, m.abbreviation || undefined)).distinctBy(a => liteKey(a));

  var allParticipants = React.useMemo(() => newLite(ExternalProjectMemberEntity, -999, ProtocolMessage.AllParticipants.niceToString()), []);
  var eocSaveMP = EntityOperationContext.fromTypeContext(p.ctx, MeetingProtocolOperation.Save);

  var implicitExternalProjectMembers = useAPI(() => {
    return Finder.fetchEntities({
      queryName: ExternalProjectMemberEntity,
      filterOptions: [
        { token: ExternalProjectMemberEntity.token(e => e.project), value: p.meetingProtocol.project },
        { token: ExternalProjectMemberEntity.token(e => e.entity.implicitlyAddedAsParticipant), value: true },
      ],
    }).then(epm => epm.notNull().map(m => toLite(m, false, m.abbreviation || undefined)));
  }, []);

  if (implicitExternalProjectMembers && implicitExternalProjectMembers.length > 0)
    responsibles.push(...implicitExternalProjectMembers);

  const user = toLite(AppContext.currentUser! as UserEntity);
  const hubKey = liteKey(toLite(p.meetingProtocol));
  const [connections, reloadConnections] = useAPIWithReload(() => conn && conn.state == HubConnectionState.Connected ?
    conn?.invoke<ProtocolClient.ProtocolConnection[]>("GetConnections", hubKey) : null, [conn?.state, hubKey], { avoidReset: true });
  
  const [pp, reloadProtocolPoints] = useAPIWithReload((signal, oldData?: ProtocolPointEntity[]) => /*delay().then(() =>*/ Finder.fetchEntities({
    queryName: ProtocolPointEntity,
    filterOptions: [{ token: ProtocolPointEntity.token(pp => pp.meetingProtocol), value: p.meetingProtocol }],
    orderOptions: [
      { token: ProtocolPointEntity.token(pp => pp.entity.agendaIndex), orderType: 'Ascending' },
      { token: ProtocolPointEntity.token(pp => pp.entity.subIndex), orderType: 'Ascending' }
    ]
  }/*)*/).then(list => {
    var modifiedPoints = p.model.protocolPoints?.filter(c => !c.element.isNew && (c.element.modified || (c.element.mixins && Object.values(c.element.mixins).some(m => m.modified))) && c.element.saving != 'saved');
    modifiedPoints.forEach(mle => {
      var oldItem = mle.element;
      var newItem = list.singleOrNull(d => d.id == oldItem?.id);
      if (newItem) {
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
        newItem.mixins = structuredClone(oldItem.mixins);
        newItem.error = structuredClone(oldItem.error);
        newItem.saving = oldItem.saving;
        newItem.modified = true;
      }
    });
    var newNodes = p.model.protocolPoints.filter(mle => mle.element.isNew && mle.element.saving != 'saved');
    p.model.protocolPoints = list.map(l => {
      var mle = newMListElement(l);
      mle.element.error = structuredClone(l.error);
      return mle;
    });
    newNodes.forEach(n => {
      n.element.subIndex = (list.filter(l => l.agendaIndex == n.element.agendaIndex).lastOrNull()?.subIndex ?? 0) + 1;      
      var mle = newMListElement(n.element);
      mle.element.error = structuredClone(n.element.error);
      p.model.protocolPoints.push(mle);
    });
    recalculateNewNodesSubIndex(p.model);
    return list;
  }), [p.meetingProtocol], { avoidReset: true });

  useSignalRGroup(conn, {
    enterGroup: co => co.send("EnterEntity", hubKey, user),
    exitGroup: co => co.send("ExitEntity", hubKey),
    deps: [hubKey]
  });

  useSignalRCallback(conn, "ReloadEntities", () => reloadProtocolPoints(), []);

  useSignalRCallback(conn, "UsersChanged", () => reloadConnections(), []);

  const tableRef = React.useRef<EntityTableController<ProtocolPointEntity, unknown>>(null);

  function handleFocus(node: ProtocolPointEntity) {
    if (!node.isNew) 
      conn.send("AddLock", hubKey, toLite(node));
  }

  function handleSaveAndRemoveLock(node: ProtocolPointEntity) {
    var lite = toLite(node, node.isNew);

    var { saving, ...cloned } = node;
    if (node.isNew || (GraphExplorer.hasChanges(cloned))) {
      node.saving = /*delay().then(() =>*/ Operations.API.executeEntity(cloned, ProtocolPointOperation.Save)/*)*/.then(g => {
        node.saving = "saved"
        forceUpdate();
        if(lite.id)
          conn?.send("RemoveLock", hubKey, lite);        
      }, error => {
        if (error instanceof ValidationError) {
          GraphExplorer.setModelState(node, error.modelState, "");
        }
        node.saving = "error";
        forceUpdate();
      });
    } else {
      conn?.send("RemoveLock", hubKey, lite);
    }
  }

  function handleSaveAndKeepLock(node: ProtocolPointEntity) {
    var lite = toLite(node, node.isNew);

    var { saving, ...cloned } = node;
    if (node.isNew || (GraphExplorer.hasChanges(cloned))) {
      node.saving = /*delay().then(() =>*/ Operations.API.executeEntity(cloned, ProtocolPointOperation.Save)/*)*/.then(g => {
        node.saving = "saved"
        forceUpdate();
      }, error => {
        if (error instanceof ValidationError) {
          GraphExplorer.setModelState(node, error.modelState, "");
        }
        node.saving = "error";
        forceUpdate();
      });
    }
  }

  function errorMsg(pp: ProtocolPointEntity, mi: MemberInfo) {
    var ms = pp.error;
    var field = mi.name.toLowerCase();
    var errMsg = ms && ms[field] && ms[field].length > 0 ? ms[field] : undefined;
    if (!errMsg)
      return null;
    return <span className='text-danger' style={{ fontSize: 14 }}>{errMsg}</span>
  }

  async function handleFindProtocols() {
    const lites = await Finder.findMany<ProtocolPointEntity>({
      queryName: ProtocolPointEntity,
      includeDefaultFilters: false,
      filterOptions: [
        { token: ProtocolPointEntity.token(a => a.project), value: p.meetingProtocol.project },
        { token: ProtocolPointEntity.token(a => a.date), operation: "LessThanOrEqual", value: p.meetingProtocol.date },
        { token: ProtocolPointEntity.token(a => a.meetingProtocol), operation: "DistinctTo", value: p.meetingProtocol },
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

    if (lites == null) {
      return undefined;
    }

    const notInclude = new Set<string>();

    const result: ProtocolPointEntity[] = [];

    for (const lite of lites) { //Promise.all replaced to avoid asking for same Agenda item twice

      var pp = await Navigator.API.fetch(lite);

      var newPP = ProtocolPointEntity.New({
        meetingProtocol: toLite(p.meetingProtocol),
        project: pp.project,
        pointType: pp.pointType,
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

          var mleAP = p.meetingProtocol.agenda.firstOrNull(a => a.element.description == agendaDescription);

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
              var newIndex = (p.meetingProtocol.agenda.max(a => a.element.index) ?? 0) + 1;

              p.meetingProtocol.agenda.push(newMListElement(AgendaPointEmbedded.New({ description: agendaDescription!, index: newIndex })));
              p.meetingProtocol.modified = true;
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

  function isReadOnly(entity: ProtocolPointEntity) {
    return p.ctx.readOnly || !entity.isNew && connections?.some(c => c.locked.some(l => is(l, toLite(entity, entity.isNew))) && !is(c.user, user)) ? true : undefined;
  }

  function FocusedUser(entity: ProtocolPointEntity) {
    var focusedUsers = connections?.filter(c => c.locked.some(l => is(l, toLite(entity, entity.isNew))));
    return focusedUsers && focusedUsers.length > 0 && <div className='d-flex' > {focusedUsers.map(u => <SmallProfilePhoto className='me-1' key={u.user.id} user={u.user} />)} </div>;
  }

  if (pp === undefined || connections === undefined) {
    return <div>{JavascriptMessage.loading.niceToString()}</div>;
  }


  return (
    <div>
      <div className='d-flex'>{connections?.map((c, i) => <span className='me-1' key={i} style={{ opacity: c.locked.length > 1 ? 1 : 0.5 }}><SmallProfilePhoto user={c.user} /></span>)}</div>
      <EntityTable ref={tableRef} ctx={modelCtx.subCtx(p => p.protocolPoints, { formSize: "xs" })}
        customKey={pp => pp.id?.toString()}
        find={!p.isReadOnly}
        onCreate={() => {
          var agendaIndex = p.model.protocolPoints?.lastOrNull()?.element.agendaIndex ?? p.meetingProtocol.agenda.firstOrNull()?.element.index;
          return Promise.resolve(ProtocolPointEntity.New({
            meetingProtocol: toLite(p.meetingProtocol),
            project: p.meetingProtocol.project,
            pointType: toLite(p.meetingProtocol.type),
            date: p.meetingProtocol.date,
            agendaIndex: agendaIndex,
            type: types?.filter(a => a.isDefault).firstOrNull()!,
            state: "Open",
            subIndex: (p.model.protocolPoints?.filter(l => l.element.agendaIndex == agendaIndex).lastOrNull()?.element.subIndex ?? 0) + 1
          }));
        }}
        onMove={(e, oldIndex, newIndex) => {
          Operations.API.executeLite(toLite(p.model.protocolPoints[oldIndex].element), ProtocolPointOperation.Move, ProtocolPointMoveModel.New({ oldIndex: oldIndex, newIndex: newIndex.index }))
            .then(res => reloadProtocolPoints());
        }}
        onFindMany={handleFindProtocols}
        createOnBlurLastRow
        remove={item => !isReadOnly(item)}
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
            if (e.isNew) {
              var mle = p.model.protocolPoints.single(mle => is(mle.element, e));
              p.model.protocolPoints.remove(mle);
              recalculateNewNodesSubIndex(p.model);
              forceUpdate();
              return Promise.resolve(false);            
            }

            Operations.API.deleteLite(toLite(e), ProtocolPointOperation.Delete).then(() => {
              Operations.notifySuccess();
              reloadProtocolPoints();
            });
          }
          return Promise.resolve(false);
        }}
        onRowHtmlAttributes={(ctx: TypeContext<ProtocolPointEntity>, row: EntityTableRowHandle<ProtocolPointEntity>) => ({
         
          onFocus: e => {
            var tr = DomUtils.closest(e.target, "tr")!;

            if (e.relatedTarget == null || tr != DomUtils.closest(e.relatedTarget as HTMLElement, "tr")) {
              handleFocus(ctx.value)
            }
          },
          onBlur: e => {
            row.props.onCreateLastRowBlur!(row, e);
            if (modelCtx.value.protocolPoints.some(mle => is(mle.element, ctx.value))) {

              if (e.relatedTarget == null ||
                DomUtils.closest(e.target, "tr") !=
                DomUtils.closest(e.relatedTarget as HTMLElement, "tr")) {
                handleSaveAndRemoveLock(ctx.value);
              }
            }
          },

          //ref: is(p.initiallyFocused, ctx.value) ? (r: HTMLTableRowElement | null) => {
          //  if (r) {
          //    if (!scrolledRef.current) {
          //      setTimeout(() => {
          //        r.scrollIntoView();
          //        scrolledRef.current = true;
          //      }, 300);
          //    }
          //  }
          //} : undefined,
          //style: { backgroundColor: is(p.initiallyFocused, ctx.value) ? "lightyellow" : undefined },
        })}
        columns={[
          {
            property: p => p.decision,
            template: (ectx) => <div>
              <EntityCombo ctx={ectx.subCtx(p => p.decision)} data={decision ?? []} mandatory={ectx.value.print ? true : "warning"} readOnly={isReadOnly(ectx.value)} helpText={errorMsg(ectx.value, ProtocolPointEntity.memberInfo(pp => pp.decision))} />
              <div className='d-flex'>
                {ectx.value.error && <FontAwesomeIcon icon="exclamation-triangle" color='red' size='2x' style={{ marginLeft: -40 }} />}
                {FocusedUser(ectx.value)}
              </div>
            </div>,
            headerHtmlAttributes: { style: { width: "8%" } },
          },
          {
            property: p => p.responsible,
            template: (ectx) => <EntityCombo ctx={ectx.subCtx(p => p.responsible)} data={[...responsibles, allParticipants]} readOnly={isReadOnly(ectx.value)}
              helpText={errorMsg(ectx.value, ProtocolPointEntity.memberInfo(pp => pp.responsible))}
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
            header: <span>{MeetingProtocolEntity.nicePropertyName(a => a.agenda[0].element.index)}</span>,
            template: (ectx, row) =>
              <div>
                <div className="d-flex">
                  <NumberLine ctx={ectx.subCtx(p => p.agendaIndex)} formGroupHtmlAttributes={{ style: { flex: "1" } }} readOnly={isReadOnly(ectx.value)}
                    valueHtmlAttributes={{
                      className: !p.meetingProtocol.agenda.some(a => a.element.index == ectx.value.agendaIndex) ? "text-danger" : undefined
                    }}
                    helpText={errorMsg(ectx.value, ProtocolPointEntity.memberInfo(pp => pp.agendaIndex))}
                    onChange={e => {
                      if (ectx.value.isNew) {
                        recalculateNewNodesSubIndex(p.model);
                        forceUpdate();
                      }
                    }}
                  />
                  <AutoLine ctx={ectx.subCtx(p => p.subIndex)} readOnly formGroupHtmlAttributes={{ style: { flex: "1" } }} />
                </div>
                {ectx.value.previous && <EntityLink lite={ectx.value.previous}>{ectx.niceName(a => a.previous)}</EntityLink>}
              </div>,
            headerHtmlAttributes: { style: { width: "5%" } },
          },
          {
            property: p => p.description,
            template: (ectx, row) => !p.meetingProtocol.project ? null : ProjectEntity.isLite(p.meetingProtocol.project) ? <DecryptCtx
              ctx={ectx.subCtx(t => t.description)}
              project={p.meetingProtocol.project}
              children={opt => {
                if (opt.isLoading)
                  return <>{JavascriptMessage.loading.niceToString()}</>;
                return (<div className="d-flex align-items-baseline">
                  {opt.isEncryped && <LockedContent project={p.meetingProtocol.project as Lite<ProjectEntity>} unlocked={opt.ctx !== undefined} />}
                  {opt.ctx !== undefined && <div className='d-flex w-100 flex-column'><HtmlEditorLine
                    ctx={opt.ctx}
                    htmlAttributes={{ style: { minHeight: 60, width: "100%" } }}
                    small
                    readOnly={ectx.readOnly || isReadOnly(ectx.value)}
                    mandatory={true}
                    initiallyFocused={ectx.value.isNew ? 300 : false}
                    handleKeybindings={e => {
                      if (e.ctrlKey) {
                        if(e.key == 's' || e.key == 'S') {
                          handleSaveAndKeepLock(ectx.value);
                          eocSaveMP?.click();
                          return true;
                        } else if (e.key == KeyNames.enter) {
                          e.preventDefault();
                          tableRef.current!.createLastRow();
                          return true;
                        }
                      } 
                      return false;
                    }}

                  />{errorMsg(ectx.value, ProtocolPointEntity.memberInfo(pp => pp.description))}</div>}
                </div>);
              }} /> : <div className='d-flex w-100 flex-column'><HtmlEditorLine
                ctx={ectx.subCtx(pp => pp.description)}
                htmlAttributes={{ style: { minHeight: 60, width: "100%" } }}
                small
                readOnly={ectx.readOnly || isReadOnly(ectx.value)}
                mandatory={true}
                initiallyFocused={ectx.value.isNew ? 300 : false}
                handleKeybindings={e => {
                  if (e.ctrlKey) {
                    if (e.key == 's' || e.key == 'S') {
                      handleSaveAndKeepLock(ectx.value);
                      eocSaveMP?.click();
                      return true;
                    } else if (e.key == KeyNames.enter) {
                      e.preventDefault();
                      tableRef.current!.createLastRow();
                      return true;
                    }
                  }
                  return false;
                }}

              />{errorMsg(ectx.value, ProtocolPointEntity.memberInfo(pp => pp.description))}</div>,
            //cellHtmlAttributes: ctx=> ({
            //  className: ctx.value.saving == "error" ? "bg-danger" : ctx.value.saving == "saved" ? "bg-success" : (ctx.value.saving instanceof Promise) ? "opacity-50" : undefined,
            //}),
            headerHtmlAttributes: {
              style: { width: "50%" },
            },
            header: <span>{ProtocolPointEntity.nicePropertyName(p => p.description)} <HTMLEditorHelp /> </span>
          },
          {
            property: p => p.type,
            template: (ectx, row) => <EntityCombo ctx={ectx.subCtx(p => p.type)} data={types?.map(t => toLite(t)) ?? []} onChange={() => row.forceUpdate()}
              helpText={errorMsg(ectx.value, ProtocolPointEntity.memberInfo(pp => pp.type))}
              readOnly={isReadOnly(ectx.value)} />,
            headerHtmlAttributes: { style: { width: "5%" } },
          },
          {
            header: "Prio",
            property: p => p.priority,
            template: (ectx) => <AutoLine ctx={ectx.subCtx(p => p.priority)} readOnly={isReadOnly(ectx.value)}
              helpText={errorMsg(ectx.value, ProtocolPointEntity.memberInfo(pp => pp.priority))} />,
            headerHtmlAttributes: { style: { width: "3%" } },
          },
          {
            property: p => p.deadline,
            template: (ectx) => <AutoLine ctx={ectx.subCtx(p => p.deadline)} mandatory={ectx.value.type?.requiresDate ? "warning" : undefined} readOnly={isReadOnly(ectx.value)}
              helpText={errorMsg(ectx.value, ProtocolPointEntity.memberInfo(pp => pp.deadline))}
            />,
            headerHtmlAttributes: { style: { width: "8%" } },
          },
          {
            property: p => p.doneOn,
            template: (ectx) => <AutoLine ctx={ectx.subCtx(p => p.doneOn)} readOnly={isReadOnly(ectx.value)}
              helpText={errorMsg(ectx.value, ProtocolPointEntity.memberInfo(pp => pp.doneOn))}
            />,
            headerHtmlAttributes: { style: { width: "8%" } },
          },
          {
            property: p => p.state,
            template: (ectx, row) => <div>
              <AutoLine ctx={ectx.subCtx(p => p.state)} readOnly={isReadOnly(ectx.value)}
                helpText={errorMsg(ectx.value, ProtocolPointEntity.memberInfo(pp => pp.state))}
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
            header: <label style={{ whiteSpace: "nowrap" }} title={ProtocolPointEntity.nicePropertyName(p => p.print)}><input disabled={p.ctx.readOnly ? true : undefined} type="checkbox" checked={modelCtx.value.protocolPoints?.filter(l => !l.element.isNew).every(a => a.element.print)} className="form-check-input" onChange={() => {
              var checked = modelCtx.value.protocolPoints?.filter(l => !l.element.isNew).every(a => a.element.print);
              p.model.protocolPoints.filter(pp => !pp.element.isNew && !isReadOnly(pp.element) && pp.element.print == checked).forEach(pp => {
                conn?.send("AddLock", hubKey, toLite(pp.element));
                pp.element.print = !checked;
                pp.element.modified = true;
                handleSaveAndRemoveLock(pp.element);
              });
              forceUpdate();
            }} /> {ProtocolPointEntity.nicePropertyName(pp => pp.print).firstUpper()[0]} </label>,

            template: (ectx) => <AutoLine ctx={ectx.subCtx(p => p.print)} onChange={forceUpdate} readOnly={isReadOnly(ectx.value)} />,
            headerHtmlAttributes: { style: { width: "2%" } },
          },
          ...p.extraColumns ?? [],
          p.confluence ? {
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


function recalculateNewNodesSubIndex(model: ProtocolModel) {
  model.protocolPoints.filter(mle => mle.element.isNew)
    .groupBy(mle => mle.element.agendaIndex)
    .forEach(gr => {
        var subIndex = (model.protocolPoints?.filter(l => l.element.agendaIndex == gr.key && !l.element.isNew).lastOrNull()?.element.subIndex ?? 0) + 1;
        gr.elements.forEach(mle => mle.element.subIndex = subIndex++);
    });
}

async function handleProtocolPointRemove(e: ProtocolPointEntity): Promise<boolean> {
  if (e.isNew)
    return true;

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

function delay() {
  return new Promise((resolve) => setTimeout(resolve, 500 + Math.random() * 500));
}
