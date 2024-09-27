import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { EntityLine, EntityTable, TypeContext, AutoLine, FormGroup, FormControlReadonly, TextBoxLine, FindOptionsAutocompleteConfig, EntityStrip, CheckboxLine } from '@framework/Lines'
import { ExperienceMessage, SkillDegreeEmbedded, SkillEntity, TrainingEntity, UserSkillEntity, UserTrainingEntity } from '../Meros.Career';
import { Finder } from '@framework/Finder';
import { Navigator } from '@framework/Navigator';
import { useForceUpdate } from '@framework/Hooks';
import { toAbsoluteUrl } from '@framework/AppContext';
import { classes } from '@framework/Globals';
import { getToString, is, Lite, MList, toLite } from '@framework/Signum.Entities';
import { EntityLink, FindOptions, SearchControl } from '@framework/Search';
import { ResultRow } from '@framework/FindOptions';
import { SkillDegreeMaster, SkillDegreeQuery, SkillDegreeTooltip } from './SkillDegree';
import { SkillClient } from '../SkillClient';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { UserQueryEntity } from '@extensions/Signum.UserQueries/Signum.UserQueries';
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';
import { UserTicketEntity } from '@extensions/Signum.Authorization/UserTicket/Signum.Authorization.UserTicket';


export function SkillDegreeStrip(p: { ctx: TypeContext<MList<SkillDegreeEmbedded>>, user?: Lite<UserEntity>, userTickRefreshKey?: number, mySkills?: boolean }): React.JSX.Element {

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

  var ac = new FindOptionsAutocompleteConfig(fo);
  ac.getItemFromEntity = (e: SkillDegreeEmbedded) => Promise.resolve(({ entity: toLite(e.skill), columns: [] }) as ResultRow);
  ac.getEntityFromItem = async (e: ResultRow) => SkillDegreeEmbedded.New({
    skill: await Navigator.API.fetch(e.entity as Lite<SkillEntity>)
  });

  async function getSkillDegree(skill: Lite<SkillEntity>): Promise<SkillDegreeEmbedded> {

    if (p.mySkills) {

      const us = (await Finder.fetchEntities({
        queryName: UserSkillEntity,
        filterOptions: [
          { token: UserSkillEntity.token(a => a.user), value: p.user },
          { token: UserSkillEntity.token(a => a.skill), value: skill },
        ]
      }))[0];

      if (us != null)
        return SkillDegreeEmbedded.New({
          skill: us.skill,
          degree: us.skillDegree ??
            (is(AuthClient.currentUser(), p.user) ? us.skillDegreeFromTalent : us.skillDegreeFromPrincipal) ??
            undefined!
        }); 

    } 

    const sk = await Navigator.API.fetch(skill);
    return SkillDegreeEmbedded.New({ skill: sk });
    
  }

  return (
    <EntityStrip ctx={p.ctx}
      labelColumns={2}
      vertical
      find
      onFindMany={() => {
        return Finder.findMany<SkillEntity>(!p.mySkills ? fo :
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
          .then(skills => skills && Promise.all(skills.map(s => getSkillDegree(s))))
      }}
      autocomplete={ac}
      view={false}
      onRenderItem={e => <div className="d-flex gap-1 align-items-center">
        <SkillDegreeQuery skill={e.skill} degree={e.degree} mandatory onChange={degree => {
          e.degree = degree!;
          e.modified = true;
          forceUpdate();
        }} readOnly={p.ctx.readOnly} />
        {p.user && <UserSkillTick skill={e.skill} user={p.user} userTickRefreshKey={p.userTickRefreshKey!} />}
        <EntityLink lite={toLite(e.skill)} />
      </div>
      }
      create={false}
    />
  );
}

function UserSkillTick(p: { skill: SkillEntity, user: Lite<UserEntity>, userTickRefreshKey: number }) {
  const [refresh, setRefresh] = React.useState(0);

  const userSkill = Finder.useFetchLites({
    queryName: UserSkillEntity,
    filterOptions: [
      { token: UserSkillEntity.token(a => a.skill), value: p.skill },
      { token: UserSkillEntity.token(a => a.user), value: p.user },
    ]
  }, [refresh, p.userTickRefreshKey], { avoidReset: true });

  return <UserSkillTickBasic skill={p.skill} user={p.user} userSkill={userSkill?.[0]} onChange={() => setRefresh(a => a + 1)} />; 
}

export function UserSkillTickBasic(p: { skill: SkillEntity, user: Lite<UserEntity>, userSkill: Lite<UserSkillEntity> | null | undefined, onChange: () => void }): JSX.Element {

  return p.userSkill == undefined ? <span>…</span> :
    p.userSkill == null ? <FontAwesomeIcon icon="user-xmark" color="#e74c3c" title={UserSkillEntity.niceName()} className="sf-pointer" onClick={async () => {
      Navigator.view(UserSkillEntity.New({ user: p.user, skill: p.skill }));
      p.onChange();
    }} /> :
      <FontAwesomeIcon icon="user-check" color="#2ecc71" className="sf-pointer" title={UserSkillEntity.niceName()} onClick={async () => {
        await Navigator.view(p.userSkill!);
        p.onChange();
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
