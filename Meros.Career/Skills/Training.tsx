import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { EntityLine, EntityTable, TypeContext, AutoLine, FormGroup, FormControlReadonly, TextBoxLine, FindOptionsAutocompleteConfig, EntityStrip, CheckboxLine } from '@framework/Lines'
import { ExperienceMessage, SkillEntity, SkillLevelDescriptionEmbedded, SkillLevelEmbedded, TrainingEntity, UserSkillEntity, UserTrainingEntity } from '../Meros.Career';
import { Finder } from '@framework/Finder';
import { Navigator } from '@framework/Navigator';
import { useForceUpdate } from '@framework/Hooks';
import { toAbsoluteUrl } from '@framework/AppContext';
import { classes } from '@framework/Globals';
import { getToString, is, Lite, MList, toLite } from '@framework/Signum.Entities';
import { EntityLink, FindOptions, SearchControl } from '@framework/Search';
import { ResultRow } from '@framework/FindOptions';
import { SkillLevelMaster, SkillLevelQuery, SkillLevelRating } from './SkillLevel';
import { SkillClient } from '../SkillClient';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { UserQueryEntity } from '@extensions/Signum.UserQueries/Signum.UserQueries';
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';

export default function Training(p: { ctx: TypeContext<TrainingEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();

  return (
    <div>

      <div className="row">
        <div className="col-sm-8">
          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(s => s.name)} />
            </div>
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(s => s.issuer)} />
            </div>
          </div>

          <div className="row">
            <div className="col-sm-4">
              <AutoLine ctx={ctx.subCtx(s => s.type)} onChange={() => {
                if (ctx.value.type != "Certificate")
                  ctx.value.expirable = false;
                forceUpdate();
              }} helpText={ctx.value.type == "Certificate" && < CheckboxLine inlineCheckbox ctx={ctx.subCtx(s => s.expirable)} />} />
            </div>
            <div className="col-sm-4">
              <AutoLine ctx={ctx.subCtx(s => s.duration)} />
            </div>
            <div className="col-sm-4">
              <AutoLine ctx={ctx.subCtx(s => s.price)} />
            </div>
          </div>

          <AutoLine ctx={ctx.subCtx(s => s.description)} />

          <LinkLine ctx={ctx.subCtx(s => s.url)} />

          {!ctx.value.isNew && <SearchControl showTitle="display-6"
            findOptions={{ queryName: UserTrainingEntity, filterOptions: [{ token: UserTrainingEntity.token(a => a.training), value: ctx.value }] }} />}

        </div>
        <div className="col-sm-4">
          <SkillLevelStripLine ctx={ctx.subCtx(a => a.skillLevels)} />
        </div>
      </div>

    


    </div>
  );

  function LinkLine({ ctx }: { ctx: TypeContext<string | null> }) {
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
}

export function SkillLevelStripLine(p: { ctx: TypeContext<MList<SkillLevelEmbedded>>, user?: Lite<UserEntity>, userTickRefreshKey?: number, mySkills?: boolean }): React.JSX.Element {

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
  ac.getItemFromEntity = (e: SkillLevelEmbedded) => Promise.resolve(({ entity: toLite(e.skill), columns: [] }) as ResultRow);
  ac.getEntityFromItem = async (e: ResultRow) => SkillLevelEmbedded.New({
    skill: await Navigator.API.fetch(e.entity as Lite<SkillEntity>)
  });

  async function getSkillLevel(skill: Lite<SkillEntity>): Promise<SkillLevelEmbedded> {

    if (p.mySkills) {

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
          .then(skills => skills && Promise.all(skills.map(s => getSkillLevel(s))))
      }}
      autocomplete={ac}
      view={false}
      onRenderItem={e => <div className="d-flex gap-1 align-items-center">
        <SkillLevelQuery skill={e.skill} level={e.level} mandatory onChange={newValue => {
          e.level = newValue!;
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

  const userSkill = Finder.useResultTableTyped({
    queryName: UserSkillEntity,
    filterOptions: [
      { token: UserSkillEntity.token(a => a.skill), value: p.skill },
      { token: UserSkillEntity.token(a => a.user), value: p.user },
    ]
  },
    {
      entity: UserSkillEntity.token(a => a.entity)
    }, [refresh, p.userTickRefreshKey], { avoidReset: true });

  return userSkill == undefined ? "…" :
    userSkill.length == 0 ? <FontAwesomeIcon icon="user-xmark" color="#e74c3c" title={UserSkillEntity.niceName()} className="sf-pointer" onClick={async () => {
      Navigator.view(UserSkillEntity.New({ user: p.user, skill: p.skill }));
      setRefresh(a => a + 1);
    }} /> :
      <FontAwesomeIcon icon="user-check" color="#2ecc71" className="sf-pointer" title={UserSkillEntity.niceName()} onClick={async () => {
        await Navigator.view(userSkill.single().entity);
        setRefresh(a => a + 1);
      }} />;
}
