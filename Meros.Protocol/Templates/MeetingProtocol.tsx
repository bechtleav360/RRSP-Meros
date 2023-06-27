import * as React from 'react'
import { DateTime } from 'luxon'
import { ValueLine, EntityLine, EntityCombo, TypeContext, EntityTable } from '@framework/Lines'
import { EntityLink } from '@framework/Search';
import { CorruptMixin, getMixin, getToString, is, JavascriptMessage, Lite, liteKey, newMListElement, toLite } from '@framework/Signum.Entities';
import * as Navigator from '@framework/Navigator';
import * as Finder from '@framework/Finder';
import * as Operations from '@framework/Operations';
import { useAPI, useForceUpdate } from '@framework/Hooks';
import { AgendaPointEmbedded, ParticipantEmbedded, MeetingProtocolEntity, ProtocolMessage, ProtocolPointDecisionEntity, ProtocolPointEntity, ProtocolPointState, ProtocolPointSubjectEntity, ProtocolPointTypeEntity, ProtocolExcelImportModel, MeetingProtocolOperation, ProjectProtocolMixin } from '../Meros.Protocol';
import { MultiFileLine } from '@extensions/Signum.Files/Files';
import { EntityTableColumn, EntityTableController } from '@framework/Lines/EntityTable';
import { getProtocolPointDefaultFilters, HTMLEditorHelp, API } from '../ProtocolClient';
import { GraphExplorer, newLite } from '@framework/Reflection';
import { assignServerChanges } from '@framework/EntityAssigner';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import MessageModal from '@framework/Modals/MessageModal';
import { classes } from '@framework/Globals';
import { KeyCodes } from '@framework/Components';
import { Followers } from './ProtocolPoint';
import { FileLine } from '@extensions/Signum.Files/Files';
import { HtmlEditorController } from '@extensions/Signum.HtmlEditor/HtmlEditor';
import { getDefaultKeyBinding } from 'draft-js';
import { getMsalAccount } from '@extensions/Signum.Authorization.ActiveDirectory/Azure/AzureADClient';
import { DecryptCtx, LockedContent } from '../Cryptography';
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine';
import { ExternalProjectMemberEntity, ProjectEntity, ProjectMemberEntity } from '../../Meros.Project/Meros.Project';
import { CustomerEntity } from '../../Meros.Project/Customers/Meros.Project.Customers';
import OutlookEventSelectorModal from './OutlookEventSelectorModal';

interface AutoSaveInfo {
  time: DateTime;
  result: "success" | "corrupt" | "error";
}

export default function MeetingProtocol(p: { ctx: TypeContext<MeetingProtocolEntity>, initiallyFocused?: Lite<ProtocolPointEntity> }) {
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });

  const [autoSaveInfo, setAutoSaveInfo] = React.useState<AutoSaveInfo | undefined>(undefined);

  const htmlController = React.useRef<HtmlEditorController | undefined>(undefined);

  const corrupt = React.useMemo<boolean>(() => {
    return Boolean(getMixin(ctx.value, CorruptMixin).corrupt) || ctx.value.protocolPoints.some(pp => getMixin(pp.element, CorruptMixin).corrupt);
  }, [ctx.value]);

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

  var subjects = Finder.useFetchLites({
    queryName: ProtocolPointSubjectEntity,
    filterOptions: [{ token: ProtocolPointSubjectEntity.token(e => e.project), value: p.ctx.value.project }],
  });

  var projectSetting = Finder.useInDBMany(ctx.value.project, {
    pushConfluence: ProjectEntity.token(p => p.entity).mixin(ProjectProtocolMixin).append(p => p.pushConfluence),
    isEncrypted: ProjectEntity.token(p => p.entity).mixin(ProjectProtocolMixin).append(p => p.encryptMeetingProtocols)
  }, [ctx.value.project]);

  var types = useAPI(() => Navigator.API.fetchAll(ProtocolPointTypeEntity), []);
  const scrolledRef = React.useRef(false);

  React.useEffect(() => {
    setAutoSaveInfo(undefined);
    let interval = setInterval(() => {
      if (htmlController.current)
        htmlController.current.saveHtml();
      GraphExplorer.propagateAllWithoutCleaning(ctx.value);
      if (ctx.value.modified) {
        getMixin(ctx.value, CorruptMixin).corrupt = true;
        getMixin(ctx.value, CorruptMixin).modified = true;
        ctx.value.protocolPoints.forEach(pp => {
          getMixin(pp.element, CorruptMixin).corrupt = true;
          getMixin(pp.element, CorruptMixin).modified = true;
        });
        ctx.frame!.execute(() =>
          Operations.API.executeEntity(ctx.value, MeetingProtocolOperation.AutoSave).then(pack => {
            assignServerChanges(ctx.value, pack.entity);
            setAutoSaveInfo({
              time: DateTime.now(), result:
                getMixin(ctx.value, CorruptMixin).corrupt || ctx.value.protocolPoints.some(pp => getMixin(pp.element, CorruptMixin).corrupt) ? 'corrupt' : 'success'
            });
            ctx.frame!.onReload();
          }).catch(e => {
            console.log(e);
            setAutoSaveInfo({ time: DateTime.now(), result: 'error' });
          }));
      }
    }, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [ctx.value]);

  async function handleFindProtocols() {
    const lites = await Finder.findMany<ProtocolPointEntity>({
      queryName: ProtocolPointEntity,
      includeDefaultFilters: false,
      filterOptions: [
        { token: ProtocolPointEntity.token(a => a.project), value: ctx.value.project },
        { token: ProtocolPointEntity.token(a => a.date), operation: "LessThanOrEqual", value: ctx.value.date },
        ctx.value.isNew ? null : { token: ProtocolPointEntity.token(a => a.meetingProtocol), operation: "DistinctTo", value: ctx.value },
        ...getProtocolPointDefaultFilters(false),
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
        subject: pp.subject,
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
    var protocol = await API.importProtocolFromExcel(model);

    if (protocol == null)
      return;

    ctx.value.title = protocol.title;
    ctx.value.date = protocol.date;
    ctx.value.startTime = protocol.startTime;
    ctx.value.endTime = protocol.endTime;
    protocol.participants.map(p => ctx.value.participants.push(p));
    protocol.agenda.map(a => ctx.value.agenda.push(a));
    protocol.protocolPoints.map(pp => ctx.value.protocolPoints.push(pp));
    fixSubIndexes(ctx.value);
    ctx.value.modified = true;
    forceUpdate();
  }

  var ctx3 = ctx.subCtx({ labelColumns: 3 });
  var ctx6 = ctx.subCtx({ labelColumns: 3 });

  const tableRef = React.useRef<EntityTableController>(null);
  var autosaveColor = autoSaveInfo == undefined ? (corrupt ? "alert-warning" : undefined):
    autoSaveInfo.result == 'success' ? "alert-success" :
      autoSaveInfo.result == 'corrupt' ? "alert-warning" : "alert-danger";

  var autosaveTime = autoSaveInfo ? ProtocolMessage.At0.niceToString(autoSaveInfo.time.toFormat("HH:mm")) : 
    corrupt ? ProtocolMessage.LastTime.niceToString() : undefined;

  return (
    <div>
        <div className="row">
          <div className="col-sm-6 d-flex align-items-center">
            <h2>{ProtocolMessage.ProtocolDetails.niceToString()}</h2>
            <button className="btn btn-xs btn-outline-secondary ms-3" style={{ height: 20, border: 0 }} onClick={handleImportExcel}><FontAwesomeIcon icon="file-excel" className="me-1" />{ProtocolMessage.Import.niceToString()}</button>
            <button className="btn btn-xs btn-outline-secondary ms-3" style={{ height: 20, border: 0 }} onClick={e => { e.preventDefault(); API.downloadExcelTemplate(); }}><FontAwesomeIcon icon="file-download" className="me-1" />{ProtocolMessage.DownloadTemplate.niceToString()}</button>
          </div>
        {autosaveColor && <div className="col-sm-6 d-flex justify-content-end">
          <div className={classes("alert", autosaveColor, "p-1 px-2 d-flex")}>
            <span>
              <FontAwesomeIcon icon={["far", "floppy-disk"]} transform="up-3" />
              <FontAwesomeIcon icon="arrows-rotate" transform="shrink-4 left-9 down-2" color="green"/>
            </span><small>
              {!autoSaveInfo ? (corrupt ? ProtocolMessage.AutosavedWithErrors0PleaseSaveManuallyToDiscoverErrors.niceToString(autosaveTime) : undefined) :
                autoSaveInfo.result == 'success' ? ProtocolMessage.AutosavedSuccessfully0.niceToString(autosaveTime) :
                  autoSaveInfo.result == 'corrupt' ? ProtocolMessage.AutosavedWithErrors0PleaseSaveManuallyToDiscoverErrors.niceToString(autosaveTime) :
                    ProtocolMessage.ErrorWhenAutosaving0PleaseSaveManually.niceToString(autosaveTime)
              }
            </small>
            </div>
  
          </div>}
        </div>
      <div className="row">
        <div className="col-sm-4">
          <EntityLine ctx={ctx3.subCtx(w => w.project)} readOnly />
          <div className="row">
            <div className="col-sm-8">
              <EntityCombo ctx={ctx3.subCtx(w => w.type)} readOnly />
            </div>
            <div className="col-sm-4">
              <ValueLine ctx={ctx3.subCtx(w => w.index)} readOnly hideIfNull />
            </div>
          </div>

          <ValueLine ctx={ctx3.subCtx(w => w.title)}

            extraButtons={() => getMsalAccount() != null && <button className="btn" onClick={async () => {

            var event = await OutlookEventSelectorModal.selectEvent({ date: DateTime.now() });
            if (event == null)
              return;

            ctx.value.title = event.subject;
            ctx.value.date = DateTime.fromISO(event.start).toISODate();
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
              internalAttendies.forEach(a => ctx.value.participants.push(newMListElement<ParticipantEmbedded>(ParticipantEmbedded.New({ member: a, }))));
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
              externalAttendies.forEach(a => ctx.value.participants.push(newMListElement<ParticipantEmbedded>(ParticipantEmbedded.New({ member: a, }))));
            }
            ctx.value.modified = true;
            forceUpdate();
            }}>{<FontAwesomeIcon icon='cloud' color="#0071ca" title={ProtocolMessage.ImportFromOutlookEvent.niceToString()} />} </button>}
          />

          <ValueLine ctx={ctx3.subCtx(w => w.isConfidential)} inlineCheckbox="block" />

        </div>
        <div className="col-sm-3">

          <div className="row">
            <div className="col-sm-6">
              <ValueLine ctx={ctx6.subCtx(w => w.date)} />
            </div>
            <div className="col-sm-6">
              <ValueLine ctx={ctx6.subCtx(w => w.version)} />
            </div>
          </div>


          <div className="row">
            <div className="col-sm-6">
              <ValueLine ctx={ctx6.subCtx(w => w.startTime)} />
            </div>
            <div className="col-sm-6">
              <ValueLine ctx={ctx6.subCtx(w => w.endTime)} />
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

      <EntityTable ctx={ctx.subCtx(p => p.participants)} columns={EntityTable.typedColumns<ParticipantEmbedded>([
        {
          property: p => p.member,
          template: (ectx, row) => <EntityLine ctx={ectx.subCtx(p => p.member)}
            findOptionsDictionary={{
              [ProjectMemberEntity.typeName]: { queryName: ProjectMemberEntity, filterOptions: [{ token: ProjectMemberEntity.token(a => a.project), value: p.ctx.value.project }] },
              [ExternalProjectMemberEntity.typeName]: {
                queryName: ExternalProjectMemberEntity,
                filterOptions: [
                  { token: ExternalProjectMemberEntity.token(a => a.project), value: p.ctx.value.project },
                ]
              },
            }}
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
          template: (ectx) => ProjectMemberEntity.isInstance(ectx.value.member) ? <ValueLine ctx={ectx.subCtx(p => p.member).cast(ProjectMemberEntity).subCtx(a => a.abbreviation)} readOnly /> :
            ExternalProjectMemberEntity.isInstance(ectx.value.member) ? <ValueLine ctx={ectx.subCtx(p => p.member).cast(ExternalProjectMemberEntity).subCtx(a => a.abbreviation)} readOnly /> : null,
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
      ])}
      />

      <EntityTable ctx={ctx.subCtx(p => p.agenda)}
        onCreate={() => Promise.resolve(AgendaPointEmbedded.New({ index: (ctx.value.agenda.lastOrNull()?.element.index ?? 0) + 1 }))}
        createOnBlurLastRow
        onChange={forceUpdate}
        columns={EntityTable.typedColumns<AgendaPointEmbedded>([
          {
            property: p => p.index,
            header: <span>{ctx.niceName(a => a.agenda[0].element.index)}
              {ctx.value.agenda.some((ap, i) => ap.element.index != (i + 1)) &&
                <a href="#" className={classes("sf-line-button sf-find ms-2")}
                  onClick={e => {

                    e.preventDefault();

                    var mapping = ctx.value.agenda
                      .map((a, i) => ({ from: a.element.index, to: i + 1 }))
                      .toObject(a => a.from.toString(), a => a.to);

                    ctx.value.agenda.forEach(a => { a.element.index = mapping[a.element.index]; a.element.modified = true; });
                    ctx.value.protocolPoints.forEach(a => { a.element.agendaIndex = mapping[a.element.agendaIndex]; a.element.modified = true; });
                    forceUpdate();
                  }}
                  title={ProtocolMessage.FixIndexes.niceToString()}>
                  {<FontAwesomeIcon icon={["fas", "wrench"]} />}
                </a>
              }
            </span>,
            template: (ectx) => <ValueLine ctx={ectx.subCtx(p => p.index)} onChange={forceUpdate} valueHtmlAttributes={{ className: ctx.value.protocolPoints.some(a => a.element.agendaIndex == ectx.value.index) ? "text-success fw-bold" : "text-muted" }} />,
            headerHtmlAttributes: { style: { minWidth: "100px" } },
          },
          {
            property: p => p.description,
            template: (ectx, row) => projectSetting === undefined ? undefined : <DecryptCtx
              ctx={ectx.subCtx(t => t.description)}
              encryptedProject={projectSetting && projectSetting.isEncrypted ? ctx.value.project : null}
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
        ])}
      />

      <EntityTable ref={tableRef} ctx={ctx.subCtx(p => p.protocolPoints, { formSize: "xs" })}
        createOnBlurLastRow
        find={!ctx.readOnly}
        onChange={() => { fixSubIndexes(ctx.value); forceUpdate(); }}
        onFindMany={handleFindProtocols}
        onCreate={() => Promise.resolve(ProtocolPointEntity.New({
          agendaIndex: ctx.value.protocolPoints.lastOrNull()?.element.agendaIndex ?? ctx.value.agenda.firstOrNull()?.element.index,
          subIndex: (ctx.value.protocolPoints.lastOrNull()?.element.subIndex ?? 0) + 1,
          type: types?.filter(a => a.isDefault).firstOrNull()!,
          state: "Open",
        }))}
        onRemove={(e: ProtocolPointEntity) => e.isNew ? Promise.resolve(true) : handleProtocolPointRemove(e)}
        onRowHtmlAttributes={(ctx: TypeContext<ProtocolPointEntity>) => ({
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
          style: is(p.initiallyFocused, ctx.value) ? { backgroundColor: "lightyellow" } : undefined,
        })}
        columns={EntityTable.typedColumns<ProtocolPointEntity>([
          {
            property: p => p.decision,
            template: (ectx) => <EntityCombo ctx={ectx.subCtx(p => p.decision)} data={decision ?? []} mandatory={ectx.value.print ? true : "warning"} />,
            headerHtmlAttributes: { style: { width: "8%" } },
          },
          {
            property: p => p.responsible,
            template: (ectx) => <EntityCombo ctx={ectx.subCtx(p => p.responsible)} data={[...responsibles, allParticipants]}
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
            headerHtmlAttributes: { style: { width: "8%" } },
          },
          {
            header: <span>{ctx.niceName(a => a.agenda[0].element.index)}
              {ctx.value.protocolPoints.some((pp, i, array) => i > 0 && array[i - 1].element.agendaIndex > pp.element.agendaIndex) &&
                <a href="#" className={classes("sf-line-button sf-find ms-2")}
                  onClick={e => {

                    e.preventDefault();
                    ctx.value.protocolPoints.sort((a, b) => a.element.agendaIndex - b.element.agendaIndex);
                    ctx.value.modified = true;
                    forceUpdate();
                  }}
                  title={ProtocolMessage.AutoSortByAgendaIndex.niceToString()}>
                  {<FontAwesomeIcon icon={["fas", "arrow-down-short-wide"]} />}
                </a>
              }
            </span>,
            template: (ectx, row) =>
              <div>
                <div className="d-flex">
                  <ValueLine ctx={ectx.subCtx(p => p.agendaIndex)} formGroupHtmlAttributes={{ style: { flex: "1" } }}
                    valueHtmlAttributes={{
                      className: !ctx.value.agenda.some(a => a.element.index == ectx.value.agendaIndex) ? "text-danger" : undefined
                    }}
                    onChange={() => {
                      fixSubIndexes(ctx.value);
                      forceUpdate();
                    }} />
                  <ValueLine ctx={ectx.subCtx(p => p.subIndex)} readOnly formGroupHtmlAttributes={{ style: { flex: "1" } }} />
                </div>
                {ectx.value.previous && <EntityLink lite={ectx.value.previous}>{ectx.niceName(a => a.previous)}</EntityLink>}
              </div>,
            headerHtmlAttributes: { style: { width: "6%" } },
          },
          {
            property: p => p.description,
            template: (ectx, row) => <DecryptCtx
              ctx={ectx.subCtx(t => t.description)}
              encryptedProject={projectSetting && projectSetting.isEncrypted ? ctx.value.project : null}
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
                    readOnly={ectx.readOnly}
                    toolbarButtons={() => <div />}
                    spellCheck
                    mandatory={true}
                    initiallyFocused={(!ectx.value.description || is(p.initiallyFocused, ectx.value)) ? 300 : undefined}
                    
                    keyBindingFn={e => {
                      if (e.ctrlKey && e.keyCode == KeyCodes.enter) {
                        e.preventDefault();
                        tableRef.current!.createLastRow();
                        return "handled";
                      }
                      
                      return getDefaultKeyBinding(e);
                    }}
                  />}
                </div>);
              }} />,
            headerHtmlAttributes: { style: { width: "30%" } },
            header: <span>{ctx.niceName(a => a.protocolPoints[0].element.description)} <HTMLEditorHelp /> </span>
          },
          {
            property: p => p.type,
            template: (ectx, row) => <EntityCombo ctx={ectx.subCtx(p => p.type)} data={types?.map(t => toLite(t)) ?? []} onChange={() => row.forceUpdate()} />,
            headerHtmlAttributes: { style: { width: "5%" } },
          },
          subjects != null && subjects.length > 0 &&
          {
            property: p => p.subject,
            template: (ectx) => <EntityCombo ctx={ectx.subCtx(p => p.subject)} data={subjects!.orderBy(a => getToString(a))} />,
            headerHtmlAttributes: { style: { width: "8%" } },
          },
          {
            header: "Prio",
            property: p => p.priority,
            template: (ectx) => <ValueLine ctx={ectx.subCtx(p => p.priority)} />,
            headerHtmlAttributes: { style: { width: "3%" } },
          },
          {
            property: p => p.deadline,
            template: (ectx) => <ValueLine ctx={ectx.subCtx(p => p.deadline)} mandatory={ectx.value.type?.requiresDate ? "warning" : undefined} />,
            headerHtmlAttributes: { style: { width: "10%" } },
          },
          {
            property: p => p.doneOn,
            template: (ectx) => <ValueLine ctx={ectx.subCtx(p => p.doneOn)} />,
            headerHtmlAttributes: { style: { width: "10%" } },
          },
          {
            property: p => p.state,
            template: (ectx, row) => <div>
              <ValueLine ctx={ectx.subCtx(p => p.state)}
                onChange={() => {
                  ectx.value.doneOn = ectx.value.state == "Done" ? DateTime.now().toISODate() : null;
                  row.forceUpdate();
                }} />
              <Followers pp={ectx.value} />
            </div>,
            headerHtmlAttributes: { style: { width: "10%" } },
          },
          {
            property: p => p.print,
            header: <label style={{ whiteSpace: "nowrap" }}><input type="checkbox" checked={ctx.value.protocolPoints.every(a => a.element.print)} className="form-check-input" onChange={() => {
              var checked = ctx.value.protocolPoints.every(a => a.element.print);
              ctx.value.protocolPoints.forEach(a => { a.element.print = !checked; a.element.modified = true; });
              forceUpdate();
            }} /> {ctx.niceName(a => a.protocolPoints[0].element.print)} </label>,

            template: (ectx) => <ValueLine ctx={ectx.subCtx(p => p.print)} onChange={forceUpdate} />,
            headerHtmlAttributes: { style: { width: "5%" } },
          },
          Options.RiskColumn,
          projectSetting?.pushConfluence ? {
            property: p => p.confluence,
            header: <label style={{ whiteSpace: "nowrap" }}><input type="checkbox" checked={ctx.value.protocolPoints.every(a => a.element.confluence)} className="form-check-input" onChange={() => {
              var checked = ctx.value.protocolPoints.every(a => a.element.confluence);
              ctx.value.protocolPoints.forEach(a => { a.element.confluence = !checked; a.element.modified = true; });
              forceUpdate();
            }} /> {ctx.niceName(a => a.protocolPoints[0].element.confluence)} </label>,
            template: (ectx) => <ValueLine ctx={ectx.subCtx(p => p.confluence)} />,
            headerHtmlAttributes: { style: { width: "5%" } },
          } : undefined,
        ])}
      />
    </div>
  );
}


function fixSubIndexes(prot: MeetingProtocolEntity) {
  prot.protocolPoints.filter(a => a.element.agendaIndex != null)
    .groupBy(a => a.element.agendaIndex)
    .forEach(gr => gr.elements.forEach((e, i) => {
      if (e.element.subIndex != (i + 1)) {
        e.element.subIndex = i + 1;
        e.element.modified = true;
      }
    }));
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

export namespace Options {
  export let RiskColumn: EntityTableColumn<ProtocolPointEntity> | undefined;
}
