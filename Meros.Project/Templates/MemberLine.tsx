import React from "react";
import { EntityLine, LineBaseProps, TypeContext } from "@framework/Lines";
import { Entity, Lite } from "@framework/Signum.Entities";
import { Finder } from "@framework/Finder";
import { ExternalMemberEntity, IDomainMember, ProjectEntity, MemberEntity } from "../Meros.Project";
import { EntityLineProps } from "../../../Framework/Signum/React/Lines/EntityLine";
import { OrderProjectEntity } from "../Orders/Meros.Project.Orders";

export default function MemberLine<T extends IDomainMember | Lite<IDomainMember> | null>({ project, ...p }: EntityLineProps<T> & { project: Lite<Entity> }): React.JSX.Element {
  return (
    <EntityLine {...p as EntityLineProps<T>}
      findOptionsDictionary={{
        [MemberEntity.typeName]: { queryName: MemberEntity, filterOptions: [{ token: MemberEntity.token(a => a.domain), value: project, frozen: true }] },
        [ExternalMemberEntity.typeName]: { queryName: ExternalMemberEntity, filterOptions: [{ token: ExternalMemberEntity.token(a => a.domain), value: project, frozen: true },] },
      }}
    />
  );
}

export function OrderProjectMemberLine<T extends IDomainMember | Lite<IDomainMember> | null>({ orderProject, ...p }: EntityLineProps<T> & { orderProject: Lite<OrderProjectEntity> }): React.JSX.Element {

  const projects = Finder.useInDBList(orderProject, OrderProjectEntity.token(o => o.entity.projects).element());

  return (
    <EntityLine {...p as EntityLineProps<T>}
      findOptionsDictionary={{
        [MemberEntity.typeName]: { queryName: MemberEntity, filterOptions: [{ token: MemberEntity.token(a => a.domain), operation: 'IsIn', value: projects, frozen: true }] },
        [ExternalMemberEntity.typeName]: { queryName: ExternalMemberEntity, filterOptions: [{ token: ExternalMemberEntity.token(a => a.domain), operation: 'IsIn', value: projects, frozen: true },] },
      }}
    />
  );
}
