import React from 'react'
import { Col } from 'antd';
import styled from 'styled-components/macro';
import DomainIcon from '../../../../../domain/DomainIcon';
import { DomainLink } from '../../../../../shared/tags/DomainLink';
import { useEntityData } from '../../../EntityContext';
import { SidebarHeader } from './SidebarHeader';

const StatusSidebar = styled.div`
    display: flex;
    flex-flow: column nowrap;
`;

const Text = styled.div`
    color: #000000;
    font-size: 16px;
    font-weight: 400;
    line-height: 24px;
    font-family: 'Graphik UHG';
    font-size: 14px;
`;

const DomainBox = styled.div`
    display: flex;
    flex-direction: column;
`;

const DomainHead = styled.div`
    display: flex;
    flex-flow: row nowrap;
    gap: 10px;
    padding-bottom: 5px;
    padding-top: 5px;
    align-items: center;
    justify-content: flex-start;
`;

interface Props {
    headerClassName?: string;
    properties?: any;
}

const SidebarDomainsSubdomains = ({headerClassName}: Props) => {
    const { entityData } = useEntityData();
    const entityDomains = entityData?.domains || [];
    const parentDomains = entityDomains?.filter((domain) => domain?.domain?.parentDomains?.count === 0);
    const childDomains = entityDomains?.filter((domain) => domain?.domain?.parentDomains?.count !== 0);

    function getSubDomains(parentDomainUrn: string) {
        return childDomains?.filter((childDomain) => {
            return childDomain?.domain?.parentDomains?.domains.find((element) => element?.urn === parentDomainUrn);
        });
    }

    return (
        <StatusSidebar>
            <SidebarHeader title="Domains/Subdomains" />
            <Col>
                {parentDomains?.map((parentDomain, idx) => {
                    const subDomains = getSubDomains(parentDomain?.domain?.urn);
                    return (
                        <DomainBox key={idx}>
                            <DomainHead>
                                <DomainIcon style={{ fontSize: '16px' }} />
                                <Text>{parentDomain?.domain?.properties?.name}</Text>
                            </DomainHead>
                            <span>
                                {subDomains?.map((element, index) => {
                                    return (
                                        <DomainLink
                                            key={index}
                                            domain={element?.domain}
                                            name={element?.domain?.properties?.name || ''}
                                        />
                                    );
                                })}
                            </span>
                        </DomainBox>
                    );
                })}
            </Col>
        </StatusSidebar>
    );
};

export default SidebarDomainsSubdomains;
