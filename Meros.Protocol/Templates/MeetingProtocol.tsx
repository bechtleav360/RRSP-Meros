import * as React from 'react'
import { DateTime } from 'luxon'
import { AutoLine, EntityLine, EntityCombo, TypeContext, EntityTable, TextBoxLine, CheckboxLine, NumberLine } from '@framework/Lines'
import { JavascriptMessage, Lite, newMListElement, toLite } from '@framework/Signum.Entities';
import { Finder } from '@framework/Finder';
import { Operations } from '@framework/Operations';
import { useAPI, useForceUpdate } from '@framework/Hooks';
import { AgendaPointEmbedded, ParticipantEmbedded, MeetingProtocolEntity, ProtocolMessage, ProtocolPointEntity, MeetingProtocolOperation, DomainProtocolMixin, ProtocolModel } from '../Meros.Protocol';
import { MultiFileLine } from '@extensions/Signum.Files/Files';
import { HTMLEditorHelp } from '../ProtocolClient';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { classes } from '@framework/Globals';
import { FileLine } from '@extensions/Signum.Files/Files';
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine';
import { ExternalMemberEntity, ProjectEntity, MemberEntity, IDomainMember, ProgramEntity, PortfolioEntity } from '../../Meros.Project/Meros.Project';
import { CustomerEntity } from '../../Meros.Project/Customers/Meros.Project.Customers';
import MemberLine from '../../Meros.Project/Templates/MemberLine';
import OutlookEventSelectorModal from './OutlookEventSelectorModal';
import { DecryptCtx, LockedContent } from '../../Meros.Project/Cryptography';
import { useSignalRConnection } from '@framework/useSignalR';
import { ProtocolPointTable } from './ProtocolPointTable';
import { IHasChanges } from '@framework/TypeContext';
import { AzureADAuthenticator } from '../../../Framework/Extensions/Signum.Authorization.AzureAD/AzureADAuthenticator';
import { LinkButton } from '@framework/Basics/LinkButton';
import { Navigator } from '@framework/Navigator';
import Member from '../../Meros.Project/Templates/Member';
import { getTypeInfo, getTypeInfos } from '@framework/Reflection';


export default function MeetingProtocol(p: { ctx: TypeContext<MeetingProtocolEntity>, initiallyFocused?: Lite<ProtocolPointEntity>, innerRef: React.Ref<IHasChanges> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });

  var projectSetting = useAPI(() => ProjectEntity.isLite(p.ctx.value.domain) == false ? Promise.resolve(null) : Finder.inDBMany(ctx.value.domain, {
    isEncrypted: ProjectEntity.token(p => p.entity.enableEncryption)
  }), [ctx.value.domain], { avoidReset: true });

  const forceUpdate = useForceUpdate();
  const conn = useSignalRConnection("/api/protocolhub");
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
          <EntityLine ctx={ctx3.subCtx(w => w.domain)} readOnly />
          <div className="row">
            <div className="col-sm-8">
              <EntityCombo ctx={ctx3.subCtx(w => w.meetingType)} readOnly />
            </div>
            <div className="col-sm-4">
              <AutoLine ctx={ctx3.subCtx(w => w.index)} readOnly hideIfNull />
            </div>
          </div>

          <TextBoxLine ctx={ctx3.subCtx(w => w.title)}

            extraButtons={() => AzureADAuthenticator.getCurrentMsalAccount() != null && <button type="button" className="btn" onClick={async () => {

              var event = await OutlookEventSelectorModal.selectEvent({ date: DateTime.now() });
              if (event == null)
                return;

              ctx.value.title = event.subject;
              ctx.value.date = DateTime.fromISO(event.start).toISODate()!;
              ctx.value.startTime = DateTime.fromISO(event.start).toFormat("HH:mm:ss");
              ctx.value.endTime = DateTime.fromISO(event.end).toFormat("HH:mm:ss");
              var internalAttendies = await Finder.fetchEntities({
                queryName: MemberEntity,
                filterOptions: [
                  { token: MemberEntity.token(e => e.entity.domain), value: ctx.value.domain },
                  {
                    token: MemberEntity.token(e => e.entity),
                    operation: "IsNotIn",
                    value: ctx.value.participants.filter(p => MemberEntity.isInstance(p.element.member)).map(p => toLite(p.element.member))
                  },
                  { token: MemberEntity.token(e => e.entity.user.entity?.email), operation: "IsIn", value: event.attendees.map(a => a.emailAddress) },
                ],
              });
              if (internalAttendies) {
                internalAttendies.forEach(a => ctx.value.participants.push(newMListElement<ParticipantEmbedded>(ParticipantEmbedded.New({ member: a, state: 'Present' }))));
              }
              var externalAttendies = await Finder.fetchEntities({
                queryName: ExternalMemberEntity,
                filterOptions: [
                  { token: MemberEntity.token(e => e.entity.domain), value: ctx.value.domain },
                  {
                    token: MemberEntity.token(e => e.entity),
                    operation: "IsNotIn",
                    value: ctx.value.participants.filter(p => ExternalMemberEntity.isInstance(p.element.member)).map(p => toLite(p.element.member))
                  },
                  { token: ExternalMemberEntity.token(e => e.entity.email), operation: "IsIn", value: event.attendees.map(a => a.emailAddress) },
                ],
              });
              if (externalAttendies) {
                externalAttendies.forEach(a => ctx.value.participants.push(newMListElement<ParticipantEmbedded>(ParticipantEmbedded.New({ member: a, state: 'Present' }))));
              }
              ctx.value.modified = true;
              forceUpdate();
            }}
              title={ProtocolMessage.ImportFromOutlookEvent.niceToString()}>
              {<FontAwesomeIcon aria-hidden={true} icon='cloud' color="#0071ca" />}
            </button>}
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

          {MeetingProtocolEntity.tryPropertyRoute(a => a.customer) && getTypeInfos(MeetingProtocolEntity.propertyRouteAssert(a => a.customer).typeReference()!).length > 0 && <EntityCombo ctx={ctx3.subCtx(w => w.customer)} findOptions={{
            queryName: CustomerEntity,
            filterOptions: [{ token: CustomerEntity.token(a => a.entity).expression<ProjectEntity[]>("Domains").any(), value: ctx.value.domain }]
          }} />}

        </div>
        <div className="col-sm-4">
          <MultiFileLine ctx={ctx.subCtx(w => w.attachments)} formGroupStyle="Basic" />
          <FileLine ctx={ctx.subCtx(w => w.generatedFile)} readOnly hideIfNull />
        </div>
      </div>

      <EntityTable ctx={ctx.subCtx(p => p.participants)}
        label={<span>
          {MeetingProtocolEntity.nicePropertyName(mp => mp.participants)}
          {ctx.value.domain && <LinkButton className='ms-2 sf-inline-button' title={MemberEntity.nicePluralName()} onClick={async e => {
            var lites = await Finder.findMany<MemberEntity>({
              queryName: MemberEntity,
              filterOptions: [
                { token: MemberEntity.token(m => m.domain), value: ctx.value.domain },
                { token: MemberEntity.token(m => m.entity), operation: 'IsNotIn', value: ctx.value.participants.map(m => m.element.member) }
              ]
            });
            if (!lites || lites.length == 0)
              return;
            var members = await Finder.fetchEntities({
              queryName: MemberEntity,
              filterOptions: [{ token: MemberEntity.token(m => m.entity), operation: 'IsIn', value: lites }]
            });
            members?.forEach(m => ctx.value.participants.push(newMListElement<ParticipantEmbedded>(ParticipantEmbedded.New({ member: m, state: 'Present' }))));
            ctx.value.modified = true;
            forceUpdate();
          }}><FontAwesomeIcon icon='magnifying-glass' /></LinkButton>}
        </span>}
        columns={[
          {
            property: p => p.member,
            template: (ectx, row) => <MemberLine
              ctx={ectx.subCtx(p => p.member)}
              project={ctx.value.domain}
              selectedMembers={ctx.value.participants.filter(p => MemberEntity.isInstance(p.element.member)).map(p => toLite(p.element.member) as Lite<MemberEntity>)}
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
            header: MemberEntity.nicePropertyName(a => a.abbreviation),
            template: (ectx) => MemberEntity.isInstance(ectx.value.member) ? <AutoLine ctx={ectx.subCtx(p => p.member).cast(MemberEntity).subCtx(a => a.abbreviation)} readOnly /> :
              ExternalMemberEntity.isInstance(ectx.value.member) ? <AutoLine ctx={ectx.subCtx(p => p.member).cast(ExternalMemberEntity).subCtx(a => a.abbreviation)} readOnly /> : null,
            headerHtmlAttributes: { style: { width: "8%" } },
          },
          {
            property: p => p.position,
            header: (() => {
              if (!ctx.value.domain) return MemberEntity.nicePropertyName(s => s.position);
              if (ctx.value.domain.EntityType === ProgramEntity.typeName) {
                return ProgramEntity.niceName() + "-" + MemberEntity.nicePropertyName(s => s.position);
              }
              if (ctx.value.domain.EntityType === ProjectEntity.typeName) {
                return ProjectEntity.niceName() + "-" + MemberEntity.nicePropertyName(s => s.position);
              }
              if (ctx.value.domain.EntityType === PortfolioEntity.typeName) {
                return PortfolioEntity.niceName() + "-" + MemberEntity.nicePropertyName(s => s.position);
              }
              return MemberEntity.nicePropertyName(s => s.position);
            })(),  
            template: (ectx) => <EntityLine ctx={ectx.subCtx(p => p.position)} readonlyAsPlainText />,
            headerHtmlAttributes: { style: { width: "20%" } },
          },
          {
            header: MemberEntity.nicePropertyName(a => a.company),
            template: (ectx) =>
              MemberEntity.isInstance(ectx.value.member) ? <EntityLine ctx={ectx.subCtx(p => p.member).cast(MemberEntity).subCtx(a => a.company)} readOnly /> :
                ExternalMemberEntity.isInstance(ectx.value.member) ? <EntityLine ctx={ectx.subCtx(p => p.member).cast(ExternalMemberEntity).subCtx(a => a.company)} readOnly /> : null,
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
                <button type="button" className={classes("btn btn-sm btn-outline-warning ms-2")}
                  onClick={e => {
                    e.preventDefault();
                    Operations.API.executeEntity(ctx.value, MeetingProtocolOperation.FixIndexes).then(pr => {
                      ctx.frame?.onReload(pr);
                    });
                  }}
                  title={ProtocolMessage.FixIndexes.niceToString()}>
                  {<FontAwesomeIcon aria-hidden={true} icon={"wrench"} />}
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
            template: (ectx, row) => ctx.value.domain && !ProjectEntity.isLite(ctx.value.domain) ? <HtmlEditorLine
              ctx={ectx.subCtx(pp => pp.description)}
              small
              readOnly={ectx.readOnly}
              mandatory={true}
            /> :
              projectSetting === undefined || ctx.value.domain == null ? undefined : <DecryptCtx
                ctx={ectx.subCtx(t => t.description)}
                project={ctx.value.domain}
              >
                {opt => {
                  if (opt.isLoading)
                    return <div>{JavascriptMessage.loading.niceToString()}</div>;

                  return (
                    <div className="d-flex align-items-baseline">
                      {opt.isEncryped && <LockedContent project={ctx.value.domain as Lite<ProjectEntity>} unlocked={opt.ctx !== undefined} />}
                      {opt.ctx && <div style={{ flexGrow: 1 }}><HtmlEditorLine
                        ctx={opt.ctx}
                        small
                        readOnly={ectx.readOnly}
                        mandatory={true}
                      /></div>}
                    </div>
                  );
                }}
              </DecryptCtx>,
            headerHtmlAttributes: { style: { width: "100%" } },
            header: <span>{ctx.niceName(a => a.agenda[0].element.description)} <HTMLEditorHelp /> </span>
          },
        ]}
      />
      {ctx.value.isNew || ctx.value.agenda.length == 0 || (ProjectEntity.isLite(ctx.value.domain) && projectSetting?.isEncrypted == null) || conn?.state != 'Connected' || < ProtocolPointTable ctx={ctx} model={model} hubConnection={conn}
        meetingProtocol={ctx.value} isEncrypted={ProjectEntity.isLite(ctx.value.domain) ? projectSetting!.isEncrypted : false} isReadOnly={ctx.readOnly} />}
    </div>
  );
}
