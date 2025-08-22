import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { AutoLine, EntityStrip, TypeContext } from '@framework/Lines';
import { SearchControl, SearchValueLine } from '@framework/Search';
import * as React from 'react';
import { CareerPathEntity, PracticeEntity, UserCareerMixin } from '../Meros.Career';
import { SimpleHtmlEditor } from './SalaryRange';

export default function Practice(p: { ctx: TypeContext<PracticeEntity> }): React.JSX.Element {
    var ctx = p.ctx.subCtx({ labelColumns: 4 });
    var ctxB = p.ctx.subCtx({ formGroupStyle: "Basic" });

    return (
        <div>

            <div className="row">
                <div className="col-sm-6">
                    <AutoLine ctx={ctx.subCtx(s => s.shortName)} />
                    <AutoLine ctx={ctx.subCtx(s => s.principalForNotifications)} />
                    <EntityStrip ctx={ctx.subCtx(s => s.practiceLeads)} />
                </div>
                <div className="col-sm-6">
                    <AutoLine ctx={ctx.subCtx(s => s.organizationalUnit)} />
                    <AutoLine ctx={ctx.subCtx(s => s.order)} />
                </div>
            </div>
            
            <AutoLine ctx={ctx.subCtx(s => s.fullName)} labelColumns={2} />

            <div className="row">
                <div className="col-sm-6">
                    {ctx.value.isNew || <SearchValueLine ctx={ctx} findOptions={{
                        queryName: UserEntity,
                        filterOptions: [{
                            token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.practice),
                            value: ctx.value,
                        }]
                    }} />}
                </div>
            </div>

            {ctx.value.isNew || <div className="mb-4">
                <SearchControl showTitle="display-7" ctx={ctx} findOptions={{
                    queryName: CareerPathEntity,
                    filterOptions: [{
                        token: CareerPathEntity.token(a => a.relatedToPractice),
                        value: ctx.value,
                    },
                    {
                        token: CareerPathEntity.token(a => a.organizationalUnit),
                        value: ctx.value.organizationalUnit,
                    }
                    ],
                    columnOptionsMode: "ReplaceAll",
                    columnOptions: [
                        { token: CareerPathEntity.token(a => a.id), },
                        { token: CareerPathEntity.token(a => a.name), },
                        { token: CareerPathEntity.token(a => a.entity.specificSkills).separatedByComma().append(a => a.skill), },
                    ],
                }} />
            </div>}

            <SimpleHtmlEditor ctx={ctxB.subCtx(a => a.description)} />
            <SimpleHtmlEditor ctx={ctxB.subCtx(a => a.goals)} />
            <SimpleHtmlEditor ctx={ctxB.subCtx(a => a.tasks)} />
            <SimpleHtmlEditor ctx={ctxB.subCtx(a => a.technologies)} />
        </div>
    );
}

