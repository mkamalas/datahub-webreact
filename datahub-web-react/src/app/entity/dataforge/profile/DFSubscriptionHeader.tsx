/* eslint-disable */
import styled from 'styled-components/macro';
import DFSubscriptionName from './DFSubscriptionName';
import { useEntityData } from '../../shared/EntityContext';
import EntityHeaderLoadingSection from '../../shared/containers/profile/header/EntityHeaderLoadingSection';
import { Typography } from 'antd';
import { FileTextOutlined } from '@ant-design/icons';

const TitleWrapper = styled.div`
    display: flex;
    flex-wrap: wrap;
    justify-content: left;
    align-items: center;

    .ant-typography-edit-content {
        padding-top: 7px;
        margin-left: 15px;
    }
`;

const BriefDescription = styled.div`
    color: rgba(0, 0, 0, 1);
    margin-top: 4px;
    margin-bottom: 8px;
    font-family: Graphik UHG;
    font-size: 14px;
`;

const HeaderContainer = styled.div`
    display: block;
    min-width: 500px;
    width: 700px;
    margin-bottom: 4px;
`;

const MainHeaderContent = styled.div`
    flex: 1;
    width: 90%;
    .entityCount {
        margin: 5px 0 -4px 0;
    }
`;

const commonIconStyling: React.CSSProperties = {
    position: 'relative',
    bottom: '3px',
    right: '3px',
    marginRight: '4px'
};

const SubscriptionType = styled(Typography.Title)`
    margin-right: 10px;
    width: 70%;
    color: #000000d9 !important;
    font-weight: 500 !important;
    font-family: "Enterprise Sans VF" !important;
    &&& {
        margin-bottom: 0;
        word-break: break-all;
    }

    .ant-typography-edit {
        font-size: 11px;
        margin-left: 10px;
        line-height: 20px;
    }
`;


export type Props = {
    dfSubscription?: any;
};

export default function DFSubscriptionHeader({ dfSubscription }: Props) {
    const { loading } = useEntityData();
    const uniqueId = dfSubscription?.info?.uniqueId || '';

    return (
        <HeaderContainer>
            <SubscriptionType style={{ border: '0'}}>
                <FileTextOutlined style={{ fontSize: '15px', color: '#000000', ...commonIconStyling}} />
                Subscription
            </SubscriptionType>
            <MainHeaderContent>
                {(loading && <EntityHeaderLoadingSection />) || (
                    <>
                        <TitleWrapper>
                            <DFSubscriptionName dfSubscription={dfSubscription} />
                        </TitleWrapper>
                        <BriefDescription>{uniqueId}</BriefDescription>
                    </>
                )}
            </MainHeaderContent>
        </HeaderContainer>
    );
}
