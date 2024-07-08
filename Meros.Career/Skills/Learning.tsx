import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { EntityLine, EntityTable, TypeContext, AutoLine, FormGroup, FormControlReadonly, TextBoxLine } from '@framework/Lines'
import { ExperienceMessage, LearningEntity, UserSkillEntity } from '../Meros.Career';
import { Finder } from '@framework/Finder';
import { Navigator } from '@framework/Navigator';
import { useForceUpdate } from '@framework/Hooks';
import { toAbsoluteUrl } from '@framework/AppContext';
import { classes } from '@framework/Globals';

export default function Learning(p: { ctx: TypeContext<LearningEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ labelColumns: 4 });
  const ctx2 = p.ctx.subCtx({ labelColumns: 2 });
  const ctxBasic = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();

  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.user)} />
        </div>
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(s => s.skill)} onChange={async () => {

            if (ctx.value.skill && ctx.value.user) {

              //Fire and forget
              var lite = await Finder.fetchLites({
                queryName: UserSkillEntity,
                filterOptions: [
                  { token: UserSkillEntity.token(a => a.user), value: ctx2.value.user },
                  { token: UserSkillEntity.token(a => a.skill), value: ctx.value.skill },
                ]
              });

              if (!lite) {
                await Navigator.view(UserSkillEntity.New({
                  user: ctx2.value.user,
                  skill: await Navigator.API.fetch(ctx.value.skill)
                }));
              }
            }
          }} />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.name)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.issuer)} />
        </div>
      </div>

      <AutoLine ctx={ctx2.subCtx(s => s.description)} />
      <AutoLine ctx={ctx2.subCtx(s => s.url)} />

      <div className="row">
        <div className="col-sm-2">
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctxBasic.subCtx(s => s.duration)} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctxBasic.subCtx(s => s.date)} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctxBasic.subCtx(s => s.expireDate)} />
        </div>
      </div>

      <AutoLine ctx={ctx2.subCtx(s => s.certificateFile)} />

    </div>
  );

  function renderLink(ctxLink: TypeContext<string | null>) {
    if (ctxLink.readOnly)
      return (
        <FormGroup ctx={ctxLink}>
          {inputId => <FormControlReadonly id={inputId} ctx={ctxLink}>
            {Boolean(ctxLink.value) && <a className="form-control-readonly" target="_blank" href={toAbsoluteUrl(ctxLink.value!)}>{ctxLink.value}</a>}
          </FormControlReadonly>}
        </FormGroup>
      );
    else
      return (
        <TextBoxLine ctx={ctxLink} onChange={forceUpdate}
          extraButtons={vl => Boolean(ctxLink.value) && <a className={classes("sf-line-button sf-view", "btn input-group-text")}
            target="_blank" href={toAbsoluteUrl(ctxLink.value!)}
            title={ExperienceMessage.OpenInNewTab.niceToString()}>
            <FontAwesomeIcon icon="up-right-from-square" />
          </a>} />
      );
  }
}
