import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { AutoLine, EntityLine, TextBoxLine, TypeContext } from '@framework/Lines'
import { useForceUpdate } from '@framework/Hooks';
import { ExternalMemberEntity } from '../Meros.Project';
import { ProjectClient } from '../ProjectClient';
import { classes } from '@framework/Globals';

export default function ExternalMember(p: { ctx: TypeContext<ExternalMemberEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  const forceUpdate = useForceUpdate();
  function refreshAbbreviation() {
    ctx.value.abbreviation = ProjectClient.getUserAbbreviation(
      ctx.value.firstName ?? "",
      ctx.value.lastName ?? "");
    ctx.value.modified = true;
    forceUpdate();
  }

  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(w => w.firstName)} onChange={() => refreshAbbreviation()} />
          <AutoLine ctx={ctx.subCtx(w => w.lastName)} onChange={() => refreshAbbreviation()} />
          <TextBoxLine ctx={ctx.subCtx(w => w.abbreviation)} extraButtons={vlc => (<a href="#" role="button" tabIndex={0} className={classes("sf-line-button", "sf-create", "btn input-group-text", p.ctx.readOnly && "disabled")}
            onClick={e => { e.preventDefault(); refreshAbbreviation() }}>
            <FontAwesomeIcon aria-hidden={true} icon={"arrows-rotate"} />
          </a>)} />
          <AutoLine ctx={ctx.subCtx(w => w.email)} />
          <AutoLine ctx={ctx.subCtx(w => w.deleted)} />
        </div>
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(w => w.domain)} />
          <EntityLine ctx={ctx.subCtx(w => w.company)} />
          <EntityLine ctx={ctx.subCtx(w => w.position)} />
          <AutoLine ctx={ctx.subCtx(w => w.implicitlyAddedAsParticipant)}  />
        </div>
      </div>
    </div>
  );
}

