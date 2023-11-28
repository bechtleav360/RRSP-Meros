import * as React from 'react'
import { TypeContext, AutoLine, TextAreaLine } from '@framework/Lines';
import { InternalProjectModel, InvestmentEntity, InvestmentMessage, OrderPositionInvestmentMixin } from '../Meros.Investment';
import { EntityLink, SearchValue, SearchValueLine } from '@framework/Search';
import { useInDB } from '@framework/Finder';
import { OrderEntity, OrderPositionEntity } from '../../Meros.Project/Orders/Meros.Project.Orders';
import { WorkLogEntity } from '../../Meros.WorkLogs/Meros.WorkLogs';

export default function InternalProject(p: { ctx: TypeContext<InternalProjectModel> }) {
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <fieldset>
        <legend>{OrderPositionEntity.niceName()}</legend>
        <AutoLine ctx={ctx.subCtx(b => b.role)} />
        <AutoLine ctx={ctx.subCtx(b => b.orderReference)} />
      </fieldset>
      <fieldset>
        <legend>{OrderEntity.niceName()}</legend>
        <AutoLine ctx={ctx.subCtx(b => b.wordTemplate)} />
        <AutoLine ctx={ctx.subCtx(b => b.signatureEmailReceiver)} />
      </fieldset>
    </div>
  );
}


