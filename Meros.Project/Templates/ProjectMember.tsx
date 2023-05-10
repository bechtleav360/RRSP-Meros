import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { ValueLine, EntityLine, TypeContext } from '@framework/Lines'
import * as Navigator from '@framework/Navigator';
import { useForceUpdate } from '@framework/Hooks';
import { ProjectMemberEntity, ProjectMessage } from '../Meros.Project';
import { getMixin, getToString } from '@framework/Signum.Entities';
import { getUserAbbreviation } from '../ProjectClient';
import { classes } from '@framework/Globals';
import { useInDB } from '@framework/Finder';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { CollectionMessage } from '@framework/Signum.External';

export default function ProjectMember(p: { ctx: TypeContext<ProjectMemberEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  const forceUpdate = useForceUpdate();

  async function refreshAbbreviation() {

    if (ctx.value.user == null)
      ctx.value.abbreviation = null;
    else {
      var user = await Navigator.API.fetch(ctx.value.user);

      ctx.value.abbreviation = getUserAbbreviation(
        getMixin(user, UserMixin).firstName ?? "",
        getMixin(user, UserMixin).lastName ?? "");
    }

    ctx.value.modified = true;
    forceUpdate();
  }

  var role = useInDB(ctx.value.user, UserEntity.token(a => a.role));

  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(w => w.user)} onChange={() => refreshAbbreviation()} helpText={getToString(role)} />
        </div>
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(w => w.project)} />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-6">
          <fieldset>
            <legend>Access Control</legend>
            <ValueLine ctx={ctx.subCtx(w => w.projectAccess)} />
            <ValueLine ctx={ctx.subCtx(w => w.hasBillingAccess)} helpText={ProjectMessage.OnlyTakeEffectsIfUserRoleIsStandardUserWithBilling.niceToString()} />
            <ValueLine ctx={ctx.subCtx(w => w.protocolAccess)} helpText={ProjectMessage.ControlsAccessTo0.niceToString(
              [
                MeetingProtocolEntity.nicePluralName(),
                ProtocolPointEntity.nicePluralName(),
                ProjectStatusReportEntity.nicePluralName(),
              ].joinComma(CollectionMessage.And.niceToString()))} />
          </fieldset>

        </div>
        <div className="col-sm-6">

          <fieldset>
            <legend>{MeetingProtocolEntity.nicePluralName()}</legend>
            <ValueLine ctx={ctx.subCtx(w => w.abbreviation)} extraButtons={vlc => (<a href="#" className={classes("sf-line-button", "sf-create", "btn input-group-text", p.ctx.readOnly && "disabled")}
              onClick={e => { e.preventDefault(); refreshAbbreviation() }}>
              <FontAwesomeIcon icon={"arrows-rotate"} />
            </a>)} />
            <EntityLine ctx={ctx.subCtx(w => w.company)} />
            <EntityLine ctx={ctx.subCtx(w => w.position)} />
          </fieldset>

          <ValueLine ctx={ctx.subCtx(w => w.deleted)} />
          <ValueLine ctx={ctx.subCtx(w => w.onlyForAccess)} helpText={ProjectMessage.TheProjectWontBeShownInYourBoardsListOrForPlanning.niceToString()} />

        </div>
      </div>
    </div>
  );
}

