import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { AutoLine, CheckboxLine, EntityLine, TextBoxLine, TypeContext } from '@framework/Lines'
import { Navigator } from '@framework/Navigator';
import { useForceUpdate } from '@framework/Hooks';
import { ProjectMemberEntity, ProjectMessage, UserProjectMixin } from '../Meros.Project';
import { getMixin, getToString } from '@framework/Signum.Entities';
import { ProjectClient } from '../ProjectClient';
import { classes } from '@framework/Globals';
import { Finder } from '@framework/Finder';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { CollectionMessage } from '@framework/Signum.External';

export default function ProjectMember(p: { ctx: TypeContext<ProjectMemberEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  const forceUpdate = useForceUpdate();

  async function refreshAbbreviation() {

    if (ctx.value.user == null)
      ctx.value.abbreviation = null;
    else {
      var user = await Navigator.API.fetch(ctx.value.user);

      ctx.value.abbreviation = ProjectClient.getUserAbbreviation(
        getMixin(user, UserProjectMixin).firstName ?? "",
        getMixin(user, UserProjectMixin).lastName ?? "");
    }

    ctx.value.modified = true;
    forceUpdate();
  }

  var role = Finder.useInDB(ctx.value.user, UserEntity.token(a => a.role));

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
            <legend>{ProjectMessage.AccessControl.niceToString()}</legend>
            <AutoLine ctx={ctx.subCtx(w => w.projectAccess)} />
            <AutoLine ctx={ctx.subCtx(w => w.hasBillingAccess)} helpText={ProjectMessage.OnlyTakeEffectsIfUserRoleIsStandardUserWithBilling.niceToString()} />
            <AutoLine ctx={ctx.subCtx(w => w.hasTimeApprovalAccess)} />
            <AutoLine ctx={ctx.subCtx(w => w.protocolAccess)} helpText={ProjectMessage.ControlsAccessToProMTModules.niceToString()} />
          </fieldset>

        </div>
        <div className="col-sm-6">

          <fieldset>
            <legend>{ProjectMessage.MeetingProtocols.niceToString()}</legend>
            <TextBoxLine ctx={ctx.subCtx(w => w.abbreviation)} extraButtons={vlc => (<a href="#" className={classes("sf-line-button", "sf-create", "btn input-group-text", p.ctx.readOnly && "disabled")}
              onClick={e => { e.preventDefault(); refreshAbbreviation() }}>
              <FontAwesomeIcon icon={"arrows-rotate"} />
            </a>)} />
            <EntityLine ctx={ctx.subCtx(w => w.company)} />
            <EntityLine ctx={ctx.subCtx(w => w.position)} />
          </fieldset>

          <AutoLine ctx={ctx.subCtx(w => w.deleted)} />
          <AutoLine ctx={ctx.subCtx(w => w.dontDeleteOnSync)} />
          <AutoLine ctx={ctx.subCtx(w => w.onlyForAccess)} helpText={ProjectMessage.TheProjectWontBeShownInYourBoardsListOrForPlanning.niceToString()} />
          <AutoLine ctx={ctx.subCtx(w => w.hideInMyProject)} />

        </div>
      </div>
    </div>
  );
}

