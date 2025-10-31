import React from 'react';
import { Button, Card } from 'antd';
import '../../../DataForge.less';
import { useHistory } from 'react-router';
import { RightOutlined } from '@ant-design/icons';
import logo from '../../../images/Bullseye.svg';

import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';

export const QuickActionsCard = ({ producerFlag }: { producerFlag: boolean }): JSX.Element => {
    const history = useHistory();
    const btnLinkProduct = '/data-forge/productRegistration/new';
    const btnLinkRegProduct = '/data-forge/datasets/myProduct';
    const btnLinkApprovals = '/data-forge/approvals';
    const btnLinkDPApprovals = '/data-forge/approvals';
    const btnLinkDataCatalog = '/data-forge/search';
    const btnLinkSubs = '/data-forge/datasets/mySubscriptions';
    const handleClick = (url, target) => {
        if (target) window.open(url);
        else history.push(url);
    };
    const me = useGetAuthenticatedUser();
    const showSubscriptions = (me && me.platformPrivileges.viewSubscriptions) || false;
    const registerDataProducts = (me && me?.platformPrivileges.registerDataProducts) || false;
    const showDataProductsApprovals = (me && me.platformPrivileges.dataProductApprovalEnabled) || false;
    const derivedProducerFlag = registerDataProducts || producerFlag;
    const title = (
        <div className="quickActionsHeader">
            <div className="img-container">
                <img src={logo} alt="quickActions" />
            </div>
        </div>
    );
    return (
        <>
            <Card
                className="quickActionsCard"
                title="Quick Actions"
                bordered={false}
                headStyle={{ border: '0px', paddingTop: '12px' }}
                bodyStyle={{ width: '286px' }}
                style={{
                    minWidth: '286px',
                    maxWidth: '286px',
                }}
            >
                <Card.Meta title={title} />
                {derivedProducerFlag && (
                    <div style={{ marginTop: '8px', marginBottom: '30px' }}>
                        <Button type="primary" onClick={() => handleClick(btnLinkProduct, '')}>
                            Register Product
                        </Button>
                    </div>
                )}
                {derivedProducerFlag && (
                    <div style={{ marginBottom: '18px' }}>
                        <Button type="link" onClick={() => handleClick(btnLinkRegProduct, '')}>
                            Registered Products
                            <RightOutlined />
                        </Button>
                    </div>
                )}
                {!derivedProducerFlag && showSubscriptions && (
                    <div style={{ marginBottom: '30px' }}>
                        <Button type="link" onClick={() => handleClick(btnLinkSubs, '')}>
                            Subscriptions <RightOutlined />
                        </Button>
                    </div>
                )}
                {showDataProductsApprovals && derivedProducerFlag && (
                    <Button type="link" onClick={() => handleClick(btnLinkDPApprovals, '')}>
                        Approvals <RightOutlined />
                    </Button>
                )}

                {!showDataProductsApprovals && derivedProducerFlag && (
                    <Button type="link" onClick={() => handleClick(btnLinkApprovals, '')}>
                        Approvals <RightOutlined />
                    </Button>
                )}

                {!derivedProducerFlag && (
                    <Button type="link" onClick={() => handleClick(btnLinkDataCatalog, '')}>
                        Data Catalog <RightOutlined />
                    </Button>
                )}
            </Card>
        </>
    );
};
