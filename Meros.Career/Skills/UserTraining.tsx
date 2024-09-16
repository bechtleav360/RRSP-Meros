import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { EntityLine, EntityTable, TypeContext, AutoLine, FormGroup, FormControlReadonly, TextBoxLine, EntityDetail, CheckboxLine } from '@framework/Lines'
import { ExperienceMessage, TrainingEntity, UserSkillEntity, UserTrainingEntity } from '../Meros.Career';
import { Finder } from '@framework/Finder';
import { Navigator } from '@framework/Navigator';
import { useForceUpdate } from '@framework/Hooks';
import { toAbsoluteUrl } from '@framework/AppContext';
import { classes } from '@framework/Globals';
import Skill from './Skill';
import { SkillLevelStripLine } from './Training';

export default function UserTraining(p: { ctx: TypeContext<UserTrainingEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ labelColumns: 4 });
  const ctxBasic = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();

  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.user)} />
          <AutoLine ctx={ctx.subCtx(s => s.cetificationCode)} />
          <AutoLine ctx={ctx.subCtx(s => s.date)} />
          <AutoLine ctx={ctx.subCtx(s => s.expireDate)} />

          <AutoLine ctx={ctx.subCtx(s => s.certificateFile)} />
          <AutoLine ctx={ctx.subCtx(s => s.notes)} />

        </div>
        <div className="col-sm-6">
          {ctx.value.training == null ?

            <EntityLine ctx={ctx.subCtx(s => s.training)} onChange={forceUpdate} /> :
            <EntityDetail ctx={ctx.subCtx(s => s.training)} onChange={forceUpdate} formGroupHtmlAttributes={{ style: { marginTop: "-10px" } }} view getComponent={tctx => {
              const tctx2 = tctx.subCtx({ readOnly: true, labelColumns: 3 });

              return (
                <div>
                  <TextBoxLine ctx={tctx2.subCtx(s => s.name)} valueHtmlAttributes={{ className: "fw-bold" }} />
                  <AutoLine ctx={tctx2.subCtx(s => s.issuer)} />
                  <AutoLine ctx={tctx2.subCtx(s => s.type)} helpText={tctx2.value.type == "Certificate" && < CheckboxLine inlineCheckbox ctx={tctx2.subCtx(s => s.expirable)} />} />

                  <div className="row">
                    <div className="col-sm-6">
                      <AutoLine ctx={tctx2.subCtx(s => s.duration)} labelColumns={6} />
                    </div>
                    <div className="col-sm-6">
                      <AutoLine ctx={tctx2.subCtx(s => s.price)} labelColumns={6} />
                    </div>
                  </div>


                  <SkillLevelStripLine ctx={tctx2.subCtx(a => a.skillLevels)} user={ctx.value.user} userTickRefreshKey={ctx.frame!.refreshCount} />
                </div>
              );
            }} />
          }
        </div>
      </div>

    </div>
  );
}
