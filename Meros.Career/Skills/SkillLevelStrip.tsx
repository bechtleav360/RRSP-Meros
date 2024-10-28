import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { EntityLine, EntityTable, TypeContext, AutoLine, FormGroup, FormControlReadonly, TextBoxLine, FindOptionsAutocompleteConfig, EntityStrip, CheckboxLine } from '@framework/Lines'
import { ExperienceMessage, SkillLevelEmbedded, SkillEntity, TrainingEntity, UserSkillEntity, UserTrainingEntity, UserCareerMixin } from '../Meros.Career';
import { Finder } from '@framework/Finder';
import { AutocompleteConstructor, Navigator } from '@framework/Navigator';
import { useForceUpdate } from '@framework/Hooks';
import { toAbsoluteUrl } from '@framework/AppContext';
import { classes } from '@framework/Globals';
import { Entity, getToString, is, Lite, MList, ModifiableEntity, toLite } from '@framework/Signum.Entities';
import { EntityLink, FindOptions, SearchControl } from '@framework/Search';
import { ResultRow } from '@framework/FindOptions';
import { SkillLevelMaster, SkillLevelQuery, SkillLevelQueryWithUser, SkillLevelTooltip, SkillLevelUser } from './SkillLevel';
import { SkillClient } from '../SkillClient';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { UserQueryEntity } from '@extensions/Signum.UserQueries/Signum.UserQueries';
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';
import { UserTicketEntity } from '@extensions/Signum.Authorization/UserTicket/Signum.Authorization.UserTicket';
import { Constructor } from '@framework/Constructor';
import { isAutocompleteConstructor } from '@framework/Lines/AutoCompleteConfig';


export function SkillLevelStrip(p: { ctx: TypeContext<MList<SkillLevelEmbedded>>, user?: Lite<UserEntity> | null, deps?: React.DependencyList, useCurrentSkillLevel?: boolean, onUserSkillChange?: () => void }): React.JSX.Element {

  if (Boolean(p.user) && p.deps == undefined)
    throw new Error("Deps is required if user is set");

  const forceUpdate = useForceUpdate();

  var fo: FindOptions = {
    queryName: SkillEntity,
    filterOptions: [
      {
        token: SkillEntity.token(a => a.isGeneral),
        value: false
      },
      {
        token: SkillEntity.token(a => a.entity),
        operation: "IsNotIn",
        value: [...p.ctx.value.map(a => a.element.skill)]
      },
    
    ]
  };

  const practice = Finder.useInDB(p.user ?? null, UserEntity.token(u => u.entity).mixin(UserCareerMixin).append(um => um.practice));

  var ac = new FindOptionsAutocompleteConfig(fo, {
    getAutocompleteConstructor: (str, foundRows) => Navigator.getAutocompleteConstructors({ name: SkillEntity.typeName }, str, {
      ctx: p.ctx,
      findOptions: fo,
      create: true,
      foundLites: foundRows.map(a => a.entity!),
    }) as AutocompleteConstructor<Entity>[]
  });
  ac.getItemFromEntity = (e: SkillLevelEmbedded) => Promise.resolve(({ entity: toLite(e.skill), columns: [] }) as ResultRow);
  ac.getEntityFromItem = async (item: ResultRow | AutocompleteConstructor<ModifiableEntity>) => {
    if (isAutocompleteConstructor(item))
      return item.onClick().then(a => {
        if (SkillEntity.isInstance(a))
          return getSkillLevel(toLite(a));

        if (SkillEntity.isLite(a))
          return getSkillLevel(a);

        return undefined;
      });
    else
      return await getSkillLevel(item.entity as Lite<SkillEntity>);
  };

  async function getSkillLevel(skill: Lite<SkillEntity>): Promise<SkillLevelEmbedded> {

    if (p.useCurrentSkillLevel) {

      const us = (await Finder.fetchEntities({
        queryName: UserSkillEntity,
        filterOptions: [
          { token: UserSkillEntity.token(a => a.user), value: p.user },
          { token: UserSkillEntity.token(a => a.skill), value: skill },
        ]
      }))[0];

      if (us != null)
        return SkillLevelEmbedded.New({
          skill: us.skill,
          level: us.skillLevel ??
            (is(AuthClient.currentUser(), p.user) ? us.skillLevelFromTalent : us.skillLevelFromPrincipal) ??
            undefined!
        }); 

    } 

    const sk = await Navigator.API.fetch(skill);
    return SkillLevelEmbedded.New({ skill: sk });
    
  }


  return (
    <EntityStrip ctx={p.ctx}
      labelColumns={2}
      vertical
      find
      onFindMany={() => {
        return Finder.findMany<SkillEntity>(!p.useCurrentSkillLevel ? fo :
          {
            ...fo,
            filterOptions: [...fo.filterOptions!, {
              token: SkillEntity.token(a => a.entity).expression<UserSkillEntity[]>("UserSkills").any().append(a => a.user),
              value: p.user,
              pinned: {
                active: "Checkbox_Checked",
                column: 1,
                label: is(AuthClient.currentUser(), p.user) ? "My Skills" : "Skills from " + getToString(p.user)
              }
            }] })
          .then(skills => skills && Promise.all(skills.map(s => getSkillLevel(s))))
      }}
      autocomplete={ac}
      view={false}
      onRenderItem={e => {

        function handleChange(level: number | null) {
            e.level = level!;
            e.modified = true;
            forceUpdate();
        }

        return (<div className="d-flex gap-1 align-items-center">
          {p.user ?
            <SkillLevelQueryWithUser skill={e.skill} level={e.level} mandatory practice={practice ?? null} onChange={handleChange} readOnly={p.ctx.readOnly} user={p.user} deps={p.deps!} /> : 
            <SkillLevelQuery skill={e.skill} level={e.level} mandatory practice={practice ?? null} onChange={handleChange} readOnly={p.ctx.readOnly} />
          }
          {p.user && <UserSkillTick skill={e.skill} user={p.user} deps={p.deps!} onChange={p.onUserSkillChange!} />}
          <EntityLink lite={toLite(e.skill)} />
        </div>)


        }
      }
      onChange={forceUpdate}
      create={false}
    />
  );
}

function UserSkillTick(p: { skill: SkillEntity, user: Lite<UserEntity>, deps: React.DependencyList, onChange: () => void }) {

  const userSkill = Finder.useFetchLites({
    queryName: UserSkillEntity,
    filterOptions: [
      { token: UserSkillEntity.token(a => a.skill), value: p.skill },
      { token: UserSkillEntity.token(a => a.user), value: p.user },
    ]
  }, p.deps, { avoidReset: true });

  return <UserSkillTickBasic skill={p.skill} user={p.user} userSkill={userSkill == undefined ? undefined : (userSkill[0] ?? null)} onUserSkillChange={p.onChange} />; 
}

export function UserSkillTickBasic(p: { skill: SkillEntity, user: Lite<UserEntity>, userSkill: Lite<UserSkillEntity> | null | undefined, onUserSkillChange: () => void }): JSX.Element {

  return p.userSkill === undefined ? <span>…</span> :
    p.userSkill == null ? <FontAwesomeIcon icon="user-xmark" color="#e74c3c" title={UserSkillEntity.niceName()} className="sf-pointer" onClick={async () => {
      await Navigator.view(UserSkillEntity.New({ user: p.user, skill: p.skill }));
      p.onUserSkillChange();
    }} /> :
      <FontAwesomeIcon icon="user-check" color="#2ecc71" className="sf-pointer" title={UserSkillEntity.niceName()} onClick={async () => {
        await Navigator.view(p.userSkill!);
        p.onUserSkillChange();
      }} />;
}


export function LinkLine({ ctx }: { ctx: TypeContext<string | null> }): JSX.Element {

  const forceUpdate = useForceUpdate();

  if (ctx.readOnly)
    return (
      <FormGroup ctx={ctx}>
        {inputId => <FormControlReadonly id={inputId} ctx={ctx}>
          {Boolean(ctx.value) && <a className="form-control-readonly" target="_blank" href={toAbsoluteUrl(ctx.value!)}>{ctx.value}</a>}
        </FormControlReadonly>}
      </FormGroup>
    );
  else
    return (
      <TextBoxLine ctx={ctx} onChange={forceUpdate}
        extraButtons={vl => Boolean(ctx.value) && <a className={classes("sf-line-button sf-view", "btn input-group-text")}
          target="_blank" href={toAbsoluteUrl(ctx.value!)}
          title={ExperienceMessage.OpenInNewTab.niceToString()}>
          <FontAwesomeIcon icon="up-right-from-square" />
        </a>} />
    );
}
