import * as React from 'react'
import { getToString, Lite } from '@framework/Signum.Entities'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import ContextMenu, { ContextMenuPosition, getPositionElement } from '@framework/SearchControl/ContextMenu';
import { Dropdown } from 'react-bootstrap';
import { BoardMessage } from '../Meros.Tasks';
import { SmallProfilePhoto } from '@extensions/Signum.Authorization/Templates/ProfilePhoto';
import { LinkButton } from '../../../Framework/Signum/React/Basics/LinkButton';


export interface UserSelectorProps {
  onOpen?: () => void;
  user: Lite<UserEntity> | null | undefined;
  onChange: (user: Lite<UserEntity> | undefined) => void;
  users?: Lite<UserEntity>[];
}

export function UserSelector({ user, onChange, users, onOpen }: UserSelectorProps): React.JSX.Element {

  const [contextMenu, setContextMenu] = React.useState<ContextMenuPosition | undefined>(undefined);

  function handleOnOpen(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    e.stopPropagation();
    onOpen && onOpen();
    if (contextMenu)
      setContextMenu(undefined);
    else
      setContextMenu(getPositionElement(e.currentTarget));
  }

  function handleOnHide() {
    setContextMenu(undefined)
  }

  var aRef = React.useRef<HTMLAnchorElement>(null);

  return (
    <div className="d-flex">
      <LinkButton title="User" onClick={handleOnOpen} className="user-button" ref={aRef}>
        {user == null ? <FontAwesomeIcon aria-hidden={true} icon="circle-user" /> : <SmallProfilePhoto user={user} />}
      </LinkButton>
      {contextMenu &&
        <ContextMenu position={contextMenu!} onHide={handleOnHide} itemsCount={users?.length ?? 0}>
          <Dropdown.Item onClick={e => { e.stopPropagation(); onChange(undefined); }}><FontAwesomeIcon aria-hidden={true} icon="circle-user" className="user-circle-none" style={{ fontSize: "22px", verticalAlign: "-5px" }} /> {BoardMessage.NoOne.niceToString()}</Dropdown.Item>
          {users && users.map(u => <Dropdown.Item key={u.id} onClick={e => { e.stopPropagation(); onChange(u); }}>
            <span className="d-flex align-items-center"> <SmallProfilePhoto user={u} /> &nbsp;{getToString(u)}</span></Dropdown.Item>)}
        </ContextMenu>
      }
    </div>
  );
}
