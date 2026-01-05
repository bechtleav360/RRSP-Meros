import React from "react";
import { EntityLine, LineBaseProps, TypeContext } from "@framework/Lines";
import { Entity, Lite } from "@framework/Signum.Entities";
import { Finder } from "@framework/Finder";
import { ExternalMemberEntity, IDomainMember, ProjectEntity, MemberEntity } from "../Meros.Project";
import { EntityLineProps } from "../../../Framework/Signum/React/Lines/EntityLine";
import { OrderProjectEntity } from "../Orders/Meros.Project.Orders";

export default function MemberLine<T extends IDomainMember | Lite<IDomainMember> | null>({ project, selectedMembers, ...p }: EntityLineProps<T> & { project: Lite<Entity>, selectedMembers?: Lite<MemberEntity>[] }): React.JSX.Element {
  return (
    <EntityLine {...p as EntityLineProps<T>}
      findOptionsDictionary={{
        [MemberEntity.typeName]: {
          queryName: MemberEntity,
          filterOptions: [
            { token: MemberEntity.token(a => a.domain), value: project, frozen: true },
            { token: MemberEntity.token(a => a.entity), operation: 'IsNotIn', value: selectedMembers }
          ]
        },
        [ExternalMemberEntity.typeName]: {
          queryName: ExternalMemberEntity,
          filterOptions: [{ token: ExternalMemberEntity.token(a => a.domain), value: project, frozen: true },]
        },
      }}
    />
  );
}

export function OrderProjectMemberLine<T extends IDomainMember | Lite<IDomainMember> | null>({ orderProject, ...p }: EntityLineProps<T> & { orderProject: Lite<OrderProjectEntity> }): React.JSX.Element {

  const domains = Finder.useInDBList(orderProject, OrderProjectEntity.token(o => o.entity.domains).element());

  return (
    <EntityLine {...p as EntityLineProps<T>}
      findOptionsDictionary={{
        [MemberEntity.typeName]: { queryName: MemberEntity, filterOptions: [{ token: MemberEntity.token(a => a.domain), operation: 'IsIn', value: domains, frozen: true }] },
        [ExternalMemberEntity.typeName]: { queryName: ExternalMemberEntity, filterOptions: [{ token: ExternalMemberEntity.token(a => a.domain), operation: 'IsIn', value: domains, frozen: true },] },
      }}
    />
  );
}
