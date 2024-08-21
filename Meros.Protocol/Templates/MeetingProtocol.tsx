import * as React from 'react'
import { DateTime } from 'luxon'
import { AutoLine, EntityLine, EntityCombo, TypeContext, EntityTable, TextBoxLine, CheckboxLine, NumberLine } from '@framework/Lines'
import { EntityLink } from '@framework/Search';
import { CorruptMixin, getMixin, getToString, is, JavascriptMessage, Lite, liteKey, newMListElement, OperationMessage, toLite, toLiteFat, toMList } from '@framework/Signum.Entities';
import { Navigator } from '@framework/Navigator';
import { Finder } from '@framework/Finder';
import { Operations } from '@framework/Operations';
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks';
import { AgendaPointEmbedded, ParticipantEmbedded, MeetingProtocolEntity, ProtocolMessage, ProtocolPointDecisionEntity, ProtocolPointEntity, ProtocolPointState, ProtocolPointTypeEntity, ProtocolExcelImportModel, MeetingProtocolOperation, ProjectProtocolMixin, ProtocolModel, ProtocolPointOperation, ProtocolPointMoveModel, ProtocolPointAlert } from '../Meros.Protocol';
import { MultiFileLine } from '@extensions/Signum.Files/Files';
import { EntityTableColumn, EntityTableController, EntityTableRowHandle } from '@framework/Lines/EntityTable';
import { ProtocolClient, HTMLEditorHelp } from '../ProtocolClient';
import { GraphExplorer, newLite } from '@framework/Reflection';
import { assignServerChanges } from '@framework/EntityAssigner';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import MessageModal from '@framework/Modals/MessageModal';
import { DomUtils, classes } from '@framework/Globals';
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
import { AutoFocus } from '../../../Framework/Signum/React/Components/AutoFocus';
import { ValidationError } from '../../../Framework/Signum/React/Services';
import Project from '../../Meros.Project/Templates/Project';
import { ProtocolPointTable } from './ProtocolPointTable';
import { IHasChanges } from '../../../Framework/Signum/React/TypeContext';


export default function MeetingProtocol(p: { ctx: TypeContext<MeetingProtocolEntity>, initiallyFocused?: Lite<ProtocolPointEntity>, innerRef: React.Ref<IHasChanges> }): React.JSX.Element {
    var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });

    var projectSetting = Finder.useInDBMany(ctx.value.project, {
        pushConfluence: ProjectEntity.token(p => p.entity).mixin(ProjectProtocolMixin).append(p => p.pushConfluence),
        isEncrypted: ProjectEntity.token(p => p.entity.enableEncryption)
    }, [ctx.value.project]);

    const forceUpdate = useForceUpdate();

    React.useImperativeHandle(p.innerRef, () => ({
        entityHasChanges: () => model.protocolPoints.some(a => a.element.saving == "error" || a.element.saving instanceof Promise) ? true : undefined
    }), [p.innerRef])

    var ctx3 = ctx.subCtx({ labelColumns: 3 });
    var ctx6 = ctx.subCtx({ labelColumns: 3 });

    const model = React.useMemo(() => ProtocolModel.New(), [ctx.value.id]);

    return (
        <div>
            <div className="row">
                <div className="col-sm-6 d-flex align-items-center">
                    <h2>{ProtocolMessage.ProtocolDetails.niceToString()}</h2>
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
                                        });
                                    }}
                                    title={ProtocolMessage.FixIndexes.niceToString()}>
                                    {<FontAwesomeIcon icon={"wrench"} />}
                                </button>
                            }
                        </span>,
                        template: (ectx) => <NumberLine ctx={ectx.subCtx(p => p.index)} onChange={forceUpdate}
                            valueHtmlAttributes={{ className: model.protocolPoints.some(a => a.element.agendaIndex == ectx.value.index) ? "text-success fw-bold" : "text-muted" }}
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

            {ctx.value.isNew || projectSetting?.isEncrypted == null || <ProtocolPointTable ctx={ctx} model={model}
                meetingProtocol={ctx.value} isEncrypted={projectSetting.isEncrypted} isReadOnly={ctx.readOnly} confluence={projectSetting.pushConfluence} />}
        </div>
    );
}
