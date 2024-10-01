import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { EntityLine, EntityTable, TypeContext, AutoLine, FormGroup, FormControlReadonly, TextBoxLine, EntityDetail, CheckboxLine } from '@framework/Lines'
import { ExperienceMessage, TrainingEntity, UserCertificateEntity, UserSkillEntity, UserTrainingEntity } from '../Meros.Career';
import { Finder } from '@framework/Finder';
import { Navigator } from '@framework/Navigator';
import { useForceUpdate } from '@framework/Hooks';
import { toAbsoluteUrl } from '@framework/AppContext';
import { classes } from '@framework/Globals';
import Skill from './Skill';
import { SkillLevelStrip } from './SkillLevelStrip';

export default function UserCertificate(p: { ctx: TypeContext<UserCertificateEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ labelColumns: 4 });
  const ctxBasic = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();
  const [refreshKey, setRefreshKey] = React.useState<number>(0);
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
          {ctx.value.certificate == null ?

            <EntityLine ctx={ctx.subCtx(s => s.certificate)} onChange={forceUpdate} /> :
            <EntityDetail ctx={ctx.subCtx(s => s.certificate)}
              onView={e => Navigator.view(e)}
              onChange={forceUpdate} formGroupHtmlAttributes={{ style: { marginTop: "-10px" } }} view getComponent={tctx => {
              const tctx2 = tctx.subCtx({ readOnly: true, labelColumns: 3 });

              return (
                <div>
                  <TextBoxLine ctx={tctx2.subCtx(s => s.name)} valueHtmlAttributes={{ className: "fw-bold" }} />
                  <AutoLine ctx={tctx2.subCtx(s => s.issuer)} />

                  <div className="row">
                    <div className="col-sm-6">
                      <AutoLine ctx={tctx2.subCtx(s => s.duration)} labelColumns={6} />
                    </div>
                    <div className="col-sm-6">
                      <AutoLine ctx={tctx2.subCtx(s => s.price)} labelColumns={6} />
                    </div>
                  </div>


                  {ctx.value.user && < SkillLevelStrip ctx={tctx2.subCtx(a => a.skillLevels)} user={ctx.value.user} deps={[ctx.frame!.refreshCount, refreshKey]} useCurrentSkillLevel onUserSkillChange={() => setRefreshKey(a => a + 1)} />}
                </div>
              );
            }} />
          }
        </div>
      </div>

    </div>
  );
}
