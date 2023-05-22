import * as React from 'react'
import { FormGroup, ValueLine, EntityLine, EntityCombo, EntityDetail, EntityRepeater, EntityTabRepeater, EntityTable, EntityAccordion, Binding } from '@framework/Lines'
import { SubTokensOptions } from '@framework/FindOptions'
import { TypeContext } from '@framework/TypeContext'
import { useForceUpdate, useUpdatedRef } from '@framework/Hooks'
import { QueryEntity } from '@framework/Signum.Basics'
import { EmailTemplateMessageComponent } from '@extensions/Signum.Mailing/Templates/EmailTemplate'
import { SearchValue, SearchValueLine } from '@framework/Search'
import { EmailTemplateEntity, EmailTemplateMessageEmbedded } from '@extensions/Signum.Mailing/Signum.Mailing.Templates'
import { ProjectEntity } from '../../Meros.Project/Meros.Project'
import { ProjectProtocolMixin } from '../Meros.Protocol'

export default function ProtocolSimpleEmailTemplate(p: { ctx: TypeContext<EmailTemplateEntity> }) {
  const forceUpdate = useForceUpdate();

  const ctx = p.ctx;

  return (
    <div>
      <ValueLine ctx={ctx.subCtx(a => a.name)} />
      {!ctx.value.isNew && <SearchValueLine ctx={ctx} findOptions={{
        queryName: ProjectEntity,
        filterOptions: [{
          groupOperation: 'Or',
          filters: [
            { token: ProjectEntity.token(a => a.entity).mixin(ProjectProtocolMixin).append(p => p.emailTemplate?.meetingProtocolInternalEmailTemplate), value: ctx.value },
            { token: ProjectEntity.token(a => a.entity).mixin(ProjectProtocolMixin).append(p => p.emailTemplate?.meetingProtocolExternalEmailTemplate), value: ctx.value },
          ]
        }]
      }} />}

      <div className="sf-email-replacements-container">
        <EntityTabRepeater ctx={ctx.subCtx(a => a.messages)} onChange={() => forceUpdate()} getComponent={(ec: TypeContext<EmailTemplateMessageEmbedded>) =>
          <EmailTemplateMessageComponent ctx={ec} queryKey={ctx.value.query!.key!} messageFormat={'HtmlSimple'} invalidate={() => forceUpdate()} />} />
      </div>
    </div>
  );
}


