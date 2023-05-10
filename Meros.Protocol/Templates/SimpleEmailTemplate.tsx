import * as React from 'react'
import { FormGroup, ValueLine, EntityLine, EntityCombo, EntityDetail, EntityRepeater, EntityTabRepeater, EntityTable, EntityAccordion, Binding } from '@framework/Lines'
import { SubTokensOptions } from '@framework/FindOptions'
import { TypeContext } from '@framework/TypeContext'
import { useForceUpdate, useUpdatedRef } from '@framework/Hooks'
import { QueryEntity } from '@framework/Signum.Basics'
import { EmailTemplateMessageComponent } from '@extensions/Signum.Mailing/Templates/EmailTemplate'
import { SearchValue, SearchValueLine } from '@framework/Search'
import { ProjectEntity } from '../../Working/Agile360.Working'
import { EmailTemplateEntity, EmailTemplateMessageEmbedded } from '@extensions/Signum.Mailing/Signum.Mailing.Templates'

export default function SimpleEmailTemplate(p: { ctx: TypeContext<EmailTemplateEntity> }) {
  const forceUpdate = useForceUpdate();

  const ctx = p.ctx;

  return (
    <div>
      <ValueLine ctx={ctx.subCtx(a => a.name)} />
      {!ctx.value.isNew && <SearchValueLine ctx={ctx} findOptions={{
        queryName: ProjectEntity,
        filterOptions: [
          ctx.value.model?.fullClassName == "Agile360.Logic.ProMT.MeetingProtocolEmailModel" ?
            {
              groupOperation: 'Or',
              filters: [
                { token: ProjectEntity.token(a => a.entity.emailTemplate?.meetingProtocolInternalEmailTemplate), value: ctx.value },
                { token: ProjectEntity.token(a => a.entity.emailTemplate?.meetingProtocolExternalEmailTemplate), value: ctx.value },
              ]
            }
             :
            ctx.value.model?.fullClassName == "Agile360.Logic.ProMT.ProjectStatusReportEmailModel" ? 
              { token: ProjectEntity.token(a => a.entity.emailTemplate?.statusReportEmailTemplate), value: ctx.value } :
              { token: ProjectEntity.token(a => a.entity.emailTemplate?.communicationLetterEmailTemplate), value: ctx.value }
        ]
      }} />}

      <div className="sf-email-replacements-container">
        <EntityTabRepeater ctx={ctx.subCtx(a => a.messages)} onChange={() => forceUpdate()} getComponent={(ec: TypeContext<EmailTemplateMessageEmbedded>) =>
          <EmailTemplateMessageComponent ctx={ec} queryKey={ctx.value.query!.key!} messageFormat={'HtmlSimple'} invalidate={() => forceUpdate()} />} />
      </div>
    </div>
  );
}


