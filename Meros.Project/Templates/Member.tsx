import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { AutoLine, CheckboxLine, EntityLine, TextBoxLine, TypeContext } from '@framework/Lines'
import { Navigator } from '@framework/Navigator';
import { useForceUpdate } from '@framework/Hooks';
import { DomainRoleEntity, IDomainEntity, MemberEntity, MemberPositionEntity,  ProjectEntity, ProjectMessage, UserProjectMixin } from '../Meros.Project';
import { getMixin, getToString, Lite, SearchMessage } from '@framework/Signum.Entities';
import { DomainToLevel, ProjectClient } from '../ProjectClient';
import { classes } from '@framework/Globals';
import { Finder } from '@framework/Finder';
import { UserEntity, UserState } from '@extensions/Signum.Authorization/Signum.Authorization';
import { CollectionMessage } from '@framework/Signum.External';
import { LinkButton } from '@framework/Basics/LinkButton';
import { PortfolioEntity } from '../Portfolio/Meros.Project.Portfolio';
import { ProgramEntity } from '../Program/Meros.Project.Program';

export default function Member(p: { ctx: TypeContext<MemberEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  const forceUpdate = useForceUpdate();

  async function refreshAbbreviation() {
    let newAbbreviation: string | null;
    if (ctx.value.user == null)
      newAbbreviation = null;
    else {
      var user = await Navigator.API.fetch(ctx.value.user);
      newAbbreviation = ProjectClient.getUserAbbreviation(
        getMixin(user, UserProjectMixin).firstName ?? "",
        getMixin(user, UserProjectMixin).lastName ?? "");
    }

    if (ctx.value.abbreviation !== newAbbreviation) {
      ctx.value.abbreviation = newAbbreviation;
      ctx.value.modified = true;
      forceUpdate();
    }
  }

  var role = Finder.useInDB(ctx.value.user, UserEntity.token(a => a.role));

  function getDomainInfo(lite: Lite<IDomainEntity> | null) {
    if (!lite) return { level: null, translation: null };
    if (PortfolioEntity.isLite(lite))
      return { level: PortfolioEntity.typeName, translation: PortfolioEntity.niceName() };
    if (ProgramEntity.isLite(lite))
      return { level: ProgramEntity.typeName, translation: ProgramEntity.niceName() };
    if (ProjectEntity.isLite(lite))
      return { level: ProjectEntity.typeName, translation: ProjectEntity.niceName() };
    return { level: null, translation: null };
  }  

  const info = getDomainInfo(ctx.value.domain);

  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(w => w.user)} onChange={() => refreshAbbreviation()} helpText={role ? ProjectMessage.Systemrole.niceToString() + " " + getToString(role):""} findOptions={{
            queryName: UserEntity,
            filterOptions: [{ token: UserEntity.token(u => u.entity).expression("Domains").notAny(), value: ctx.value.domain, frozen: true }]
          }} />
        </div>
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(w => w.domain)} onChange={e => { ctx.value.role = null!; forceUpdate(); }} />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(w => w.role)}
            label={ProjectMessage._0Role.niceToString(info.translation ?? ProjectMessage.NeutralRole.niceToString())}
            findOptions={{
            queryName: DomainRoleEntity,
            filterOptions: [{
              token: DomainRoleEntity.token(a => a.level),
              value: info.level
            }]
          }} />
        </div>
        <div className="col-sm-6">

          <fieldset>
            <legend>{ProjectMessage.MeetingProtocols.niceToString()}</legend>
            <TextBoxLine ctx={ctx.subCtx(w => w.abbreviation)} extraButtons={vlc => (<LinkButton title={SearchMessage.Refresh.niceToString()} className={classes("sf-line-button", "sf-create", "btn input-group-text", p.ctx.readOnly && "disabled")}
              onClick={e => { refreshAbbreviation() }}>
              <FontAwesomeIcon aria-hidden={true} icon={"arrows-rotate"} />
            </LinkButton>)} />
            <EntityLine ctx={ctx.subCtx(w => w.company)} />
            <EntityLine ctx={ctx.subCtx(w => w.position)} findOptions={{
              queryName: MemberPositionEntity,
              filterOptions: [{
                groupOperation: "Or", filters: [
                  { token: MemberPositionEntity.token(p => p.level), value: null },
                  { token: MemberPositionEntity.token(p => p.level), value: DomainToLevel(ctx.value.domain) },
                ]
              }]
            }}
            />
          </fieldset>

          <AutoLine ctx={ctx.subCtx(w => w.deleted)} />
          <AutoLine ctx={ctx.subCtx(w => w.dontDeleteOnSync)} />
          <AutoLine ctx={ctx.subCtx(w => w.onlyForAccess)} helpText={ProjectMessage.The0WontBeShownInYourBoardsListOrForPlanning.niceToString(info.translation ?? ProjectMessage.NeutralElement.niceToString())} />
        </div>
      </div>
    </div>
  );
}

