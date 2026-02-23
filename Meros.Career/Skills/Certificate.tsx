import * as React from 'react'
import { Alert } from 'react-bootstrap'
import { TypeContext, AutoLine, EntityStrip } from '@framework/Lines'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { CertificateEntity, TrainingEntity, UserCertificateEntity, UserTrainingEntity } from '../Meros.Career';
import { useForceUpdate } from '@framework/Hooks';
import { SearchControl } from '@framework/Search';
import { LinkLine, SkillLevelStrip } from './SkillLevelStrip';
import { Entity } from '@framework/Signum.Entities';
import Markdown from 'react-markdown';
import { useIsPreview } from './Skill';
import { LinkButton } from '@framework/Basics/LinkButton';
import { CareerMarkdown } from '../Career/CareerMarkdown';


export default function Certificate(p: { ctx: TypeContext<CertificateEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();

  const [isPreview, setIsPreview] = useIsPreview(p.ctx.value);

  return (
    <div>
      {ctx.value.isNew && <div className="alert alert-warning" role="alert">
        You are creating a new Certificate type that will be seen by anyone.<br />
        Avoid creating certificates that are too unrelated with our core business. <br />
        Try to fill all the information that you know, including the skill levels that you think this certificate provides, not the ones you currently have.
      </div>}

      {p.ctx.readOnly && <Alert variant="info">
        Only Principals can change this Certificate because it is in state Accepted or it is already in use by other Talents.
      </Alert>}
      <div className="row">
        <div className="col-sm-8">
          <div className="row">
            <div className="col-sm-8">
              <AutoLine ctx={ctx.subCtx(s => s.name)} />
            </div>
            <div className="col-sm-4">
              <AutoLine ctx={ctx.subCtx(s => s.issuer)} />
            </div>
          </div>

          <div className="row">
            <div className="col-sm-4">
              <AutoLine ctx={ctx.subCtx(s => s.level)} />
              <AutoLine ctx={ctx.subCtx(s => s.role)} />
              <AutoLine ctx={ctx.subCtx(s => s.renewalFrequency)} />
            </div>
            <div className="col-sm-4">
              <AutoLine ctx={ctx.subCtx(s => s.product)} />
              <AutoLine ctx={ctx.subCtx(s => s.subject)} />
              <AutoLine ctx={ctx.subCtx(s => s.lastUpdated)} />
            </div>
            <div className="col-sm-4">
              <AutoLine ctx={ctx.subCtx(s => s.examPrice)} />
            </div>
          </div>

          <LinkLine ctx={ctx.subCtx(s => s.url)} />

          <LinkButton title="View Certificate" onClick={e => { setIsPreview(!isPreview); }}>
            <FontAwesomeIcon icon={isPreview ? "edit" : "eye"} className="me-1" />{isPreview ? "Edit" : "Preview"}
          </LinkButton>

          {isPreview ?
            <CareerMarkdown content={ctx.value.description}/> :
            <AutoLine ctx={ctx.subCtx(s => s.description)} />
          }



          {!ctx.value.isNew && <SearchControl showTitle="display-6"
            findOptions={{ queryName: UserCertificateEntity, filterOptions: [{ token: UserCertificateEntity.token(a => a.certificate), value: ctx.value }] }} />}

        </div>
        <div className="col-sm-4">
          <SkillLevelStrip ctx={ctx.subCtx(a => a.skillLevels)} />

          <EntityStrip ctx={ctx.subCtx(a => a.dependencies)} />
        </div>
      </div>

    </div>
  );

}
