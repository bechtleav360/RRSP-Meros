import * as React from 'react'
import { AutoLine, EntityLine, EntityCombo, TypeContext, FormGroup, CheckboxLine } from '@framework/Lines'
import { EntityLink, SearchValueLine } from '@framework/Search';
import { Finder } from '@framework/Finder';
import { Navigator } from '@framework/Navigator';
import { JavascriptMessage, Lite, toLite } from '@framework/Signum.Entities';
import { useForceUpdate } from '@framework/Hooks';
import { MeetingTypeEntity, ProtocolMessage, ProtocolPointEntity } from '../Meros.Protocol';
import { DateTime } from 'luxon';
import { ProtocolClient, HTMLEditorHelp, ShowFormattedDescription } from '../ProtocolClient';
import { DecryptCtx, LockedContent } from '../../Meros.Project/Cryptography';
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine';
import { FileLine } from '@extensions/Signum.Files/Files';
import { toAbsoluteUrl } from '@framework/AppContext';
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import MemberLine from '../../Meros.Project/Templates/MemberLine';

export default function ProtocolPoint(p: { ctx: TypeContext<ProtocolPointEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ readOnly: p.ctx.value.meetingProtocol ? true : undefined, formGroupStyle: "Basic" });
  var ctx4 = ctx.subCtx({ labelColumns: 4 });

  const forceUpdate = useForceUpdate();
  const [isDone, setIsDone] = React.useState<boolean>(ctx.value.state == "Done");

  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(w => w.domain)} readOnly={!ctx.value.isNew} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx4.subCtx(w => w.date)} readOnly />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-6">
          {ctx.value.meetingProtocol ?
            <EntityLine ctx={ctx.subCtx(w => w.meetingProtocol)} readOnly onView={p => Navigator.view(p, { extraProps: { initiallyFocused: toLite(ctx.value) } })} /> :
            <EntityCombo ctx={ctx.subCtx(w => w.meetingType)} mandatory initiallyFocused findOptions={{
              queryName: MeetingTypeEntity,
              filterOptions: [{ token: MeetingTypeEntity.token(a => a.forProtocolPoint), value: true }]
            }} />}
        </div>
        <div className="col-sm-6">
          <FormGroup ctx={ctx4} label="Index"
            helpText={ctx.value.previous && <EntityLink lite={ctx.value.previous}>{ctx.niceName(a => a.previous)}</EntityLink>}>
            {() => <div className="row">
              <div className="col-sm-12">
                <AutoLine ctx={ctx4.subCtx(w => w.agendaIndex)} readOnly formGroupStyle="SrOnly" />
              </div>
              {/*<div className="col-sm-6">*/}
              {/*  <AutoLine ctx={ctx4.subCtx(w => w.subIndex)} readOnly formGroupStyle="SrOnly" />*/}
              {/*</div>*/}
            </div>}
          </FormGroup>
        </div>
      </div>

      <div className="row">
        <div className="col-sm-2">
          <CheckboxLine ctx={ctx.subCtx(pp => pp.isPrivate)} inlineCheckbox="block" onChange={forceUpdate} />
        </div>
        <div className="col-sm-10">
          {ctx.value.isPrivate && <small ><div className="alert alert-warning p-1 m-0">{ProtocolMessage.ProtocolPointIsOnlyVisibleForCreatorAndResponsible.niceToString()}</div></small>}
        </div>
      </div>

      <span >
        <label className="label-sm">{ProtocolPointEntity.nicePropertyName(pp => pp.description)}</label> <HTMLEditorHelp hideNewItem={true} />
        {ctx.value.domain && !ProjectEntity.isLite(ctx.value.domain) && <div style={{ flexGrow: 1 }}><HtmlEditorLine
          ctx={ctx.subCtx(pp => pp.description, { formGroupStyle: 'None' })}
          small
          htmlAttributes={{ style: { width: "100%", backgroundColor: ctx.readOnly ? "var(--bs-secondary-bg)" : "" } }}
          readOnly={ctx.readOnly}
          toolbarButtons={() => <div />}
          mandatory
        /></div> }
        {ctx.value.domain && ProjectEntity.isLite(ctx.value.domain) && <DecryptCtx
          ctx={ctx.subCtx(t => t.description)}
          project={ctx.value.domain}
          children={opt => {
            if (opt.isLoading)
              return <>{JavascriptMessage.loading.niceToString()}</>;
            return (<div className="d-flex align-items-baseline">
              {opt.isEncryped && <LockedContent project={ctx.value.domain as Lite<ProjectEntity>} unlocked={opt.ctx !== undefined} />}
              {opt.ctx !== undefined && <div style={{ flexGrow: 1 }}><HtmlEditorLine
                ctx={opt.ctx.subCtx({ formGroupStyle: 'None' })}
                small
                htmlAttributes={{ style: { width: "100%", backgroundColor: opt.ctx.readOnly ? "var(--bs-secondary-bg)" : "" } }}
                readOnly={opt.ctx.readOnly}
                toolbarButtons={() => <div />}
                mandatory
              /></div>}
            </div>);
          }} />}
      </span>
      

      <div className="row mt-4 mb-4">
        <div className="col-sm-6">
          <EntityCombo ctx={ctx4.subCtx(w => w.decision)}
            mandatory={ctx4.value.print ? true : "warning"} />
        </div>
        <div className="col-sm-6">
          <MemberLine ctx={ctx4.subCtx(w => w.responsible)} mandatory={ctx4.value.print ? true : "warning"} project={ctx.value.domain} />
        </div>
      </div>

      {ctx.value.meetingProtocol && <SearchValueLine ctx={ctx}
        valueToken={ProtocolPointEntity.token("AgendaDescription")}
        onRender={v =>  <ShowFormattedDescription
          data={v}
          project={ctx.value.domain}
          htmlAttributes={{ style: { width: "100%", padding: "0 10px", border: "1px solid var(--bs-secondary-bg)", backgroundColor: ctx.readOnly ? "var(--bs-secondary-bg)" : "" } }}
        />}
      />}

      <div className="row mb-4">
        <div className="col-sm-12">
          <EntityCombo ctx={ctx4.subCtx(w => w.type)} onChange={() => forceUpdate()} />
          {ProtocolClient.Options.protocolPointTypeExtension?.(ctx.value)}
        </div>
      </div>

      <div className="row">
        <div className="col-sm-6">
          <FileLine ctx={ctx4.subCtx(w => w.attachment)} maxSizeInBytes={100 * 1024 * 1024} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(n => n.fileLocationLink)} onChange={forceUpdate}
            helpText={ctx.value.fileLocationLink && <a href={toAbsoluteUrl(ctx.value.fileLocationLink)}>{ProtocolMessage.OpenLink.niceToString()}</a>}
          />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-3">
          <AutoLine ctx={ctx4.subCtx(w => w.priority)} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx4.subCtx(w => w.state)} onChange={() => {
            ctx.value.doneOn = ctx.value.state == "Done" ? DateTime.now().toISODate()! : null;
            setIsDone(ctx.value.state == "Done");
            forceUpdate();
          }} />
          <Followers pp={ctx.value} />
        </div>
        {/*<div className="col-sm-3">*/}
        {/*  <AutoLine ctx={ctx4.subCtx(w => w.deadline)} mandatory={ctx4.value.type?.requiresDate ? "warning" : undefined} />*/}
        {/*</div>*/}

        {/*<div className="col-sm-3">*/}
        {/*  <AutoLine ctx={ctx4.subCtx(w => w.doneOn)} readOnly={!isDone} />*/}
        {/*  {ctx.value.meetingProtocol && <CheckboxLine ctx={ctx4.subCtx(w => w.print)} inlineCheckbox />}*/}
        {/*</div>*/}
      </div>

    </div>
  );
}

export function Followers(p: { pp: ProtocolPointEntity }): React.JSX.Element | null {

  const followers = Finder.useQuery(p.pp.isNew ? null : {
    queryName: ProtocolPointEntity,
    filterOptions: [{ token: ProtocolPointEntity.token(a => a.previous), value: p.pp }],
    columnOptions: [],
    columnOptionsMode: "ReplaceAll"
  });

  if (followers == null || followers.rows.length == 0)
    return null;



  if (followers.rows.length == 1) {
    var lite = followers.rows[0].entity!;
    return <EntityLink lite={lite}>{ProtocolMessage.Following.niceToString()}</EntityLink>;
  }

  return (
    <div className="d-flex">
      <span className="me-2">{ProtocolMessage.Following.niceToString()}:</span>{followers.rows.map(r => <EntityLink lite={r.entity!} />)}
    </div>
  );
}

