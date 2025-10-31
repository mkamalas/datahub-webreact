import {Button, Modal, Row, Table} from 'antd';
import React, { useEffect, useState } from 'react';
import './AccessDetailsModal.less';
import { startCase } from 'lodash';
import { EntityType, ProvisioningStatus } from '../../../types.generated';
import { useEntityRegistry } from '../../useEntityRegistry';
import openInNew from '../../../images/open_in_new.svg';
import { useGetDfSubscriptionQuery } from '../../../graphql/dfSubscription.generated';
import { useListContainersByDataProductQuery } from '../../../graphql/dataproduct.generated';
import { useGetHcdpIdentityQuery } from '../../../graphql/hcdpIdentity.generated';
import { useGetDataPlatformInstanceQuery } from '../../../graphql/dataPlatformInstance.generated';
import { SubscriptionStatus } from '../shared';

type Container = {
    urn: string;
    name: string;
    bootStrapServers: string | undefined | null;
}
type Props = {
    subscriptionUrn: string;
    subscriptionName: string;
    resourceGroup: string;
    dataAccessGroupName: string;
    productUrn: string;
    productName: string;
    platformName: string
    platformInstanceName: string;
    prmId: string;
    accessDetails?: [] | undefined;
    accessRole?: string | undefined;
    userDetails?: string | undefined;
    visible: boolean;
    additionalProps?: any;
    onClose: () => void;
    accessDetailsType?: AccessDetailsType;
};

export const UHGDwaasLogin = (): JSX.Element => {
    const uhgDwaasLogin = 'https://uhg-uhgdwaas.snowflakecomputing.com/console';
    return (
        <Button type="link" href={`${uhgDwaasLogin}`} target="_blank" rel="noreferrer" className="btn-link">
           <span style={{fontSize: '14px'}}>UHG DWaaS Login</span>
        </Button>
    );
};

export const UHGOptumcareLogin = (): JSX.Element => {
    const uhgOptumcareLogin = 'https://uhg_optumcare.east-us-2.azure.snowflakecomputing.com/console';
    return (
        <Button type="link" href={`${uhgOptumcareLogin}`} target="_blank" rel="noreferrer" className="btn-link">
           <span style={{fontSize: '14px'}}>UHG Optum Care Login</span>
        </Button>
    );
};

export const UHGSdrpLogin = (): JSX.Element => {
    const uhgSdrpLogin = 'https://uhg-uhgsdrp_ha.snowflakecomputing.com/console';
    return (
        <Button type="link" href={`${uhgSdrpLogin}`} target="_blank" rel="noreferrer" className="btn-link">
           <span style={{fontSize: '14px'}}>UHG SDRP Login</span>
        </Button>
    );
};

export const UHGOptumRxLogin = (): JSX.Element => {
    const uhgOptumRxLogin = 'https://uhg-optumrx.snowflakecomputing.com/console';
    return (
        <Button type="link" href={`${uhgOptumRxLogin}`} target="_blank" rel="noreferrer" className="btn-link">
           <span style={{fontSize: '14px'}}>UHG OptumRx Login</span>
        </Button>
    );
};


export const ProductSite = ({ platform }): JSX.Element => {
    let productSite = 'https://docs.hcp.uhg.com/strategic-data-repository-platform-(sdrp)/compute_tenant#role-hierarchy';
    if (platform && platform === 'kafka'){
        productSite = 'https://hcc-dataplatforms.optum.com/docs/kafka/kafka-general';
    }
    return (
        <Button type="link" href={`${productSite}`} target="_blank" rel="noreferrer" className="btn-link">
            <span style={{fontSize: '14px'}}>Product Site</span>
        </Button>
    );
};
export const PlatformGeneralDetails = ({platformName , platformInstanceName}): JSX.Element => {
    return (
        <><p className="all-content-heading">Platform instance general details</p><p className="instructions-list">
            {platformName &&
                <>
                    {platformName === 'snowflake' &&
                        <SnowflakeInstructions platformInstanceName={platformInstanceName} />}
                    {platformName === 'kafka' &&
                        <KafkaInstructions platformName={platformName} />}
                    {platformName === 'teradata' && <TeraDataInstructions platformName={platformName} platformInstance={platformInstanceName} />}
                </>}
        </p></>
    );
}

export const CredentialDetails = (
    {
        platformName,
        accessDetails,
        customProperties,
        additionalProps
    }: {
        platformName: any;
        accessDetails: any;
        customProperties: any;
        additionalProps?: any;
    }
): JSX.Element => {
    const customPropsLen = customProperties.length;
    const customPropertiesWith4Keys = customProperties.slice(0, 4);
    const [showMore, setShowMore] = useState(false);
    // Filter the user array to get the service accounts and user accounts
    const serviceAccounts = accessDetails?.filter((user) => user?.accountType === 'N' || user?.accountType === 'G');
    const userAccounts = accessDetails?.filter((user) => user?.accountType === 'P');

    return (
        <>
            <p className="all-content-heading">Credentials</p>
            <div className="credential-information">
                {platformName &&
                    <>
                        {platformName === 'snowflake' &&
                            <>
                                {serviceAccounts && serviceAccounts?.length > 0 &&
                                    <>
                                        <p className="all-information">
                                            {serviceAccounts?.length > 1
                                                ? 'Provisioned Service Accounts:'
                                                : 'Provisioned Service Account:'
                                            }
                                        </p>
                                        {serviceAccounts?.map((user) => (
                                            <ul className="instructions-list">
                                                <li key={user}>
                                                    {user?.identifier}
                                                </li>
                                            </ul>
                                        ))}
                                    </>
                                }
                                {userAccounts && userAccounts?.length > 0 &&
                                    <>
                                        <p className="all-information">Provisioned User Account:</p>
                                        {userAccounts?.map((user) => (
                                            <ul className="instructions-list">
                                                <li key={user}>
                                                    {user?.identifier}
                                                </li>
                                            </ul>
                                        ))}
                                    </>
                                }
                                <p className="all-information">
                                    {ShowMoreComponent(customPropsLen, showMore, customProperties, customPropertiesWith4Keys, setShowMore)}
                                </p>
                            </>}
                        {platformName === 'kafka' &&
                            <>
                                <ul className="instructions-list">
                                    {ShowMoreComponent(customPropsLen, showMore, customProperties, customPropertiesWith4Keys, setShowMore)}
                                </ul>
                            </>
                        }
                        {platformName === 'teradata' &&
                            <>
                                {
                                    userAccounts && userAccounts?.length > 0 &&
                                    <>
                                        {userAccounts?.map((user) => (
                                            user?.status === 'SUCCESS' &&
                                            <ul className="instructions-list">
                                                <li key={user}>
                                                    MSID: {user?.identifier}
                                                </li>
                                            </ul>
                                        ))}
                                    </>
                                }
                        {
                            additionalProps?.secureBackedSubscriptionRoles ?
                                <>
                                Roles Granted
                                    <>
                                        {
                                            additionalProps?.secureBackedSubscriptionRoles?.map((role) => (
                                                <ul className="instructions-list">
                                                    <li key={role?.urn}>
                                                        {role?.properties?.name} - {role?.properties?.description}
                                                    </li>
                                                </ul>
                                            ))
                                        }
                                    </>
                                </> : null
                        }
                                {/* <ul className="instructions-list">
                                    {ShowMoreComponent(customPropsLen, showMore, customProperties, customPropertiesWith4Keys, setShowMore)}
                                </ul> */}
                            </>
                        }
                    </>
                }
            </div>
        </>
    );
}

export const ShowMoreComponent = (customPropsLen, showMore, customProperties, customPropertiesWith4Keys, setShowMore) : JSX.Element => {

    return (
        <>
            {showMore &&
                <>
                    {customProperties?.map((properties) => (
                        <li key={properties}>
                            {properties}
                        </li>
                    ))}
                </> 
            }
            {!showMore &&
                <>
                    {customPropertiesWith4Keys?.map((properties) => (
                        <li key={properties}>
                            {properties}
                        </li>
                    ))}
                </> 
            }
            {customPropsLen > 4 && 
                <h6 style={{fontSize: '14px', paddingTop: '3px',margin: '3px'}}>
                    <button className="btn info" onClick={() => setShowMore(!showMore)}>
                    {showMore ? "Show less" : "Show more"}
                    </button>
                </h6>
            }
        </>
    )

}

export const ConnectionInformation = ({platformName, platformInstanceName, kafkaContainer, columns}): JSX.Element => {
    return (
        <>
            <br />
            {platformName !== 'teradata' && <p className="all-content-heading">Connection information</p>}<p className="all-information">
                {platformName &&
                    <>
                        {platformName === 'snowflake' && platformInstanceName === 'uhg_dwaas' &&
                            <>
                                <UHGDwaasLogin />
                                <ul className="instructions-list">
                                    <li>
                                        <b>Account Identifier: </b>uhg-uhgdwaas
                                    </li>
                                    <li>
                                        <b>Browser Login: </b>
                                        <Button
                                            type="link"
                                            href="https://uhg-uhgdwaas.snowflakecomputing.com/console"
                                            target="_blank"
                                            rel="noreferrer"
                                            className="btn-link"
                                        >
                                            <span style={{fontSize: '14px'}}>https://uhg-uhgdwaas.snowflakecomputing.com/console</span>
                                        </Button>
                                    </li>
                                    <li>
                                        <b>Connector Path: </b>uhg_uhgdwaas.east-us-2.azure
                                    </li>
                                </ul>
                            </>}{' '}
                        {platformName === 'snowflake' && platformInstanceName === 'uhg_optumcare' &&
                            <>
                                <UHGOptumcareLogin />
                                <ul className="instructions-list">
                                    <li>
                                        <b>Account Identifier: </b>uhg_optumcare
                                    </li>
                                    <li>
                                        <b>Browser Login: </b>
                                        <Button
                                            type="link"
                                            href="https://uhg_optumcare.east-us-2.azure.snowflakecomputing.com/console"
                                            target="_blank"
                                            rel="noreferrer"
                                            className="btn-link"
                                        >
                                            <span style={{fontSize: '14px'}}>https://uhg_optumcare.east-us-2.azure.snowflakecomputing.com/console</span>
                                        </Button>
                                    </li>
                                    <li>
                                        <b>Connector Path: </b>uhg_optumcare.east-us-2.azure
                                    </li>
                                </ul>
                            </>}{' '}
                        {platformName === 'snowflake' && platformInstanceName === 'uhg_sdrp' &&
                            <>
                                <UHGSdrpLogin />
                                <ul className="instructions-list">
                                    <li>
                                        <b>Account Identifier: </b>UHGSDRP
                                    </li>
                                    <li>
                                        <b>Browser Login: </b>
                                        <Button
                                            type="link"
                                            href="https://uhg-uhgsdrp_ha.snowflakecomputing.com/console"
                                            target="_blank"
                                            rel="noreferrer"
                                            className="btn-link"
                                        >
                                            <span style={{fontSize: '14px'}}>https://uhg-uhgsdrp_ha.snowflakecomputing.com/console</span>
                                        </Button>
                                    </li>
                                    <li>
                                        <b>Connector Path: </b>lra58363.east-us-2.azure
                                    </li>
                                </ul>
                            </>}{' '}
                        {platformName === 'snowflake' && platformInstanceName === 'optum_rx' &&
                            <>
                                <UHGOptumRxLogin />
                                <ul className="instructions-list">
                                    <li>
                                        <b>Account Identifier: </b>uhg-optumrx
                                    </li>
                                    <li>
                                        <b>Browser Login: </b>
                                        <Button
                                            type="link"
                                            href="https://uhg-optumrx.snowflakecomputing.com/console"
                                            target="_blank"
                                            rel="noreferrer"
                                            className="btn-link"
                                        >
                                            <span style={{fontSize: '14px'}}>https://uhg-optumrx.snowflakecomputing.com/console</span>
                                        </Button>
                                    </li>
                                    <li>
                                        <b>Connector Path: </b>usa83616.east-us-2.azure
                                    </li>
                                </ul>
                            </>}{' '}
                        {platformName === 'kafka' &&
                            <Table
                                className="container-table"
                                dataSource={kafkaContainer}
                                columns={columns}
                                pagination={{ pageSize: 3 }}
                            />
                        }
                    </>}
            </p>
        </>
    )
}

export const getContainerInfo = (searchResults, platformInstance) => {
    const containers: Container[] = [];
    searchResults?.forEach((container) => {
        if( container?.entity?.dataPlatformInstance?.instanceId !== platformInstance) {
            return;
        }
        
        const bs = container?.entity?.properties?.customProperties?.find((cp) => cp.key === 'primaryBootstrapServers')?.value;
        containers.push({
            urn: container?.entity?.urn,
            name: container?.entity?.properties?.name,
            bootStrapServers: bs?.split(' ')?.join('\n'),
        });
    });
    const uniqueContainers = containers && containers?.filter((e, i) => containers?.findIndex((a) => a?.urn === e?.urn) === i);
    return uniqueContainers;
};

type ProductProps = {
    name: string;
    urn: string;
};
export const ProductDetails = ({ name, urn }: ProductProps): JSX.Element => {
    const entityRegistry = useEntityRegistry();
    const productLink = entityRegistry.getEntityUrl(EntityType.DataProduct, urn);
    return (
        <Button
            type="link"
            href={productLink}
            target="_blank"
            rel="noreferrer"
            className="btn-link"
            style={{
                padding: 0,
                height: 'auto',
                lineHeight: 1.4,
                whiteSpace: 'normal',
                maxWidth: '100%',
                textAlign: 'left',
            }}
        >
            <span
                className="product-name-wrapper"
                style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: 4,
                    maxWidth: '100%',
                    whiteSpace: 'normal',
                    wordBreak: 'break-word',
                    overflowWrap: 'anywhere',
                }}
            >
                <b style={{ whiteSpace: 'normal', wordBreak: 'break-word' }}>{name}</b>
                <img src={openInNew} alt="open new" style={{ flexShrink: 0 }} />
            </span>
        </Button>
    );
};
export const SnowflakeInstructions = ({platformInstanceName}): JSX.Element => {
    const piName = startCase(platformInstanceName.toLowerCase().replace("_"," "))
    return (
        <p className="all-information">
            This Subscription grants access to a Data Product hosted within the <b>{piName} Snowflake</b> Platform.
            <br />
            To start using your Subscription:
            <ul className="instructions-list">
                <li>
                    Click the login link to navigate to the Snowflake UI in your browser
                </li>
                <li>
                    Click the &quot;Sign in using AzureAD&quot; button if prompted. This will sign you in via
                    Optum SSO. Do NOT login with manual username/password.
                </li>
                <li>
                    In the left bottom corner, click your name and select the role named after your access group (see Credentials section below).
                </li>
                <li>
                    You are now able to start executing queries against any {piName} Snowflake data products
                    your HCP access group is subscribed to!
                </li>
                <li>
                    For full documentation and advanced connection options, please visit the<ProductSite platform="snowflake" />
                </li>
            </ul>
        </p>
    );
};
export const KafkaInstructions = ({platformName}): JSX.Element => {
    return (
        <p className="all-information">
            This Subscription grants access to a Data Product hosted within the <b>{platformName}</b> Platform.
            <br />
            To start using your Subscription:<br/>
            <ul className="instructions-list">
                <li>
                    Download the certificate you received via e-mail OR request a new download via HCP Console.
                </li>
                <li>
                    Configure your Kafka Consumer to use the downloaded certificate.
                </li>
                <li>
                    You are now able to consume from any Kafka topics your HCP Resource Group is subscribed to!
                </li>
                <li>
                    For full documentation please visit the {platformName}<ProductSite platform="kafka" />
                </li>
            </ul>
        </p>
    );
};

export const TeraDataInstructions = ({ platformName, platformInstance }): JSX.Element => {
    const piUrn = "urn:li:dataPlatformInstance:(urn:li:dataPlatform:" + platformName + "," + platformInstance + ")";
    const {
        data: dpiData,
        loading: dpiLoading,
        error: dpiError
    } = useGetDataPlatformInstanceQuery({
        variables: { urn: piUrn }
    });

   const description = dpiData?.dataPlatformInstance?.properties?.description

    return (
        <p className="all-information">
            <ul className="instructions-list">
                <li>
                    {description}
                </li>
                <li>
                If connecting to NHI from UAIS, go to
                <a href='https://docs.hcp.uhg.com/united-ai-studio/consume-enterprise-data-products-and-custom-data'
                style={{
                    fontSize: '14px',
                    fontWeight: 400,
                    color: 'rgba(0, 102, 245, 1)',
                    display: 'inline-flex',
                }}
                target="_blank"
                rel="noreferrer"
            >
                &nbsp;UAIS Data SDK.&nbsp;
            </a>
                 If connecting to NHI directly, go to
                 <a href='https://nhi.optum.com/doclib.html'
                style={{
                    fontSize: '14px',
                    fontWeight: 400,
                    color: 'rgba(0, 102, 245, 1)',
                    display: 'inline-flex',
                }}
                target="_blank"
                rel="noreferrer"
            >
                &nbsp;NHI Document Library&nbsp;
            </a>
             &gt;&gt; 
            <a href='https://uhgazure.sharepoint.com/sites/B1C/300/336/336.4/E001/Forms/ByCat1.aspx?FilterField1=%5Fx0043%5Fat1&FilterValue1=Teradata&FilterType1=Lookup&viewid=5b08d7f5%2D6590%2D40f6%2Db640%2D3edb5ff10241'
                style={{
                    fontSize: '14px',
                    fontWeight: 400,
                    color: 'rgba(0, 102, 245, 1)',
                    display: 'inline-flex',
                }}
                target="_blank"
                rel="noreferrer"
            >
                &nbsp;Teradata&nbsp;
            </a>
             &gt;&gt; 
            <a href='https://uhgazure.sharepoint.com/:w:/r/sites/B1C/300/336/336.4/_layouts/15/Doc.aspx?sourcedoc=%7BC391B1CF-1B4D-4D54-A6F8-4633A2C60B9E%7D&file=Teradata_FAQ.doc&action=default&mobileredirect=true'
                style={{
                    fontSize: '14px',
                    fontWeight: 400,
                    color: 'rgba(0, 102, 245, 1)',
                    display: 'inline-flex',
                }}
                target="_blank"
                rel="noreferrer"
            >
                &nbsp;Teradata_FAQ.
            </a>
                </li>
            </ul>
        </p>
    );
};

export const getAccountType = (user) => {
    const accountType = user?.properties?.customProperties?.filter(
        (prop) => prop.key === 'uht-IdentityManagement-AccountType',
    );
    return accountType?.length > 0 ? accountType[0].value : '';
};

export const GetAccessDetail = (result, userUrn, prmPartner, serviceAccountsData) => {
    if (
        result?.dfSubscriptionMVP?.status === SubscriptionStatus.Active &&
        result?.dfSubscriptionProvisioningStatus?.status === ProvisioningStatus.Success
    ) {
        if (result?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.properties?.enableSubscriptionLevelProvisioning) {
            const subscriptionStatus = result?.hcdpIdentity?.userProvisioningStatuses?.filter(
                (userStatus) => userUrn === userStatus?.user?.urn && userStatus?.accessProvisioningPartner === prmPartner  &&
                userStatus?.status === 'SUCCESS' &&
                userStatus?.subscriptionStatuses?.filter(
                    (subStatus) => subStatus?.subscriptionUrn === result?.urn
                ),
            )
        ?.map((userStatus) => ({
            status: userStatus?.subscriptionStatuses?.find((subStatus) => subStatus?.subscriptionUrn === result?.urn)?.status || '',
            identifier: userStatus?.user?.username || '',
            accountType: getAccountType(userStatus?.user) || '',
        })) || [];

            if (subscriptionStatus?.[0]?.status === ProvisioningStatus.Success || subscriptionStatus?.[0]?.status === ProvisioningStatus.Denied) {
                return subscriptionStatus || [];
            }
        }
        else {
            return (
                result?.hcdpIdentity?.userProvisioningStatuses
                    ?.filter((userStatus) => (
                        (userUrn  === userStatus?.user?.urn ||
                            (serviceAccountsData?.some((sa) => sa.urn === userStatus?.user?.urn)))
                            && userStatus?.status === 'SUCCESS' && userStatus?.accessProvisioningPartner === prmPartner)
                    )
                    ?.map((userStatus) => ({
                        status: userStatus?.status || '',
                        identifier: userStatus?.user?.info?.email || '',
                        accountType: getAccountType(userStatus?.user) || '',
                    })) || []
            );
        }
        return [];
    }};

export const CustomData = (subsData, identityUrn, userDetails, platformName, prmId, accessRole) : string[] => {
    const prmPartner = subsData?.dfSubscription?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.properties?.prmPartner || undefined;

    const customProps = [''];
    const [identityData, setIdentityData] = useState<any>(null);
    const {
        data: identityRec,
        loading: identityLoading,
        error: identityError,
    } = useGetHcdpIdentityQuery({ skip: !identityUrn && identityUrn == undefined, variables: { urn: identityUrn || '' } });

    useEffect(() => {
        if ( !identityLoading && !identityError && identityRec !== null) {
            setIdentityData(identityRec);
        }
    },[identityRec, identityLoading, identityError, identityUrn])

    const [customProperties, setCustomProperties] = useState(['']);
    const subsProvsProperties = subsData?.dfSubscription?.dfSubscriptionProvisioningStatus?.customProperties || undefined
    const userProperties = identityData?.hcdpIdentity?.userProvisioningStatuses?.filter((userStatus) => userDetails === userStatus?.user?.urn).filter((platform) => prmPartner === platform?.accessProvisioningPartner) || undefined
    const partnerProperties = identityData?.hcdpIdentity?.partnerStatuses?.filter((platform) => prmPartner === platform?.accessProvisioningPartner) || undefined

    const subUserProvsProperties = identityData?.hcdpIdentity?.userProvisioningStatuses?.filter((platform) => prmPartner === platform?.accessProvisioningPartner)
    ?.filter((userStatus) => 
        userStatus?.subscriptionStatuses?.filter((subStatus) => subStatus?.subscriptionUrn === subsData?.dfSubscription?.urn)
    .map((subStatus) => ({customProperties: subStatus?.customProperties}))) || undefined

    let flagVal = false;

    useEffect(() => {

        if (customProps.length == 1 && customProps[0] == '') {
            customProps.shift();
        }

        if(subsProvsProperties && subsProvsProperties?.length > 0) {
            subsProvsProperties.map((cs) => {
                if (cs.key == "sdrp-role" || cs.key == "certificate-id") {
                    flagVal = true;
                }
                customProps.push(`${cs.key  } : ${  cs.value}`)
            })
        }

        if(userProperties && userProperties?.length > 0) {
            userProperties.map((cs) => {
                flagVal = ConcatCustomProperties(cs, customProps, flagVal);
            })
        }

        if (subUserProvsProperties && subUserProvsProperties?.length > 0) {
            for (let key in subUserProvsProperties) {
                const filteredSubProps = subUserProvsProperties[key]?.subscriptionStatuses?.filter((subStatus) => subStatus?.subscriptionUrn === subsData?.dfSubscription?.urn)
                if (filteredSubProps && filteredSubProps?.length > 0) {
                    filteredSubProps.map((cs) => {
                        flagVal = ConcatCustomProperties(cs, customProps, flagVal);
                    })
                }
            }
        }

        if(partnerProperties && partnerProperties?.length > 0) {
            partnerProperties.map((cs) => {
                flagVal = ConcatCustomProperties(cs, customProps, flagVal);
            })
        }

        if (!flagVal && platformName === "snowflake"){
            customProps.push(`sdrp-role` + ` : ${  accessRole?.toUpperCase()?.replaceAll('-', '_')  }_CMPT_ROLE`)
        }
        if (!flagVal && platformName === "kafka"){
            customProps.push(`certificate-id` + ` : ${  prmId  }/hcc-dataplatform-certificate-v1/hcdp-identity-${  prmId}`)
        }
        if (!flagVal && platformName === "teradata"){
            customProps.push(`Secure roles` + ` : ${  accessRole?.toUpperCase()?.replaceAll('-', '_')  }`)
        }

        setCustomProperties(customProps);
    },[subsData, identityData, prmId, accessRole])

    return customProperties;
};

export const ConcatCustomProperties = (cs, customProps, hasKey) : boolean => {
    cs?.customProperties?.map((prop) => {
        if (!customProps.includes(`${prop.key  } : ${  prop.value}`)) {
            if (!hasKey || (prop.key != "sdrp-role" && prop.key != "certificate-id")) {
                customProps.push(`${prop.key  } : ${  prop.value}`);
            }
        }
        if (!hasKey && (prop.key == "sdrp-role" || prop.key == "certificate-id" || prop.key == "Snowflake Role")) {
            hasKey = true;
        }
    })
    return hasKey;
}

export const AccessInstructionsWithoutProvisioning = (): JSX.Element => {
    return <>
        <p className="all-information">
            To gain access to the data in this Data Product, refer to the Access Guide
            in the data product documentation or reach out to the product owners.
        </p>
        <br />
    </>
}

export const enum AccessDetailsType {
    MODAL = 'MODAL',
    INLINE = 'INLINE',
}

export const AccessDetailsSetupModal = ({
    subscriptionUrn,
    subscriptionName,
    resourceGroup,
    dataAccessGroupName,
    productUrn,
    productName,
    platformName,
    platformInstanceName,
    prmId,
    accessDetails,
    accessRole,
    userDetails,
    visible,
    additionalProps,
    accessDetailsType = AccessDetailsType.MODAL,
    onClose,
}: Props) => {
    const title = 'Data access';
    const columns = [
        {
            key: "name",
            title: "Kafka Cluster",
            dataIndex: "name",
        },
        {
            key: "bootStrapServers",
            title: "Bootstrap Servers",
            dataIndex: "bootStrapServers",
        }
    ]
    const [kafkaContainer, setKafkaContainer] = useState<Container[]>();
    const [subscriptionData, setSubscriptionData] = useState<any>(null);
    const [identityUrn, setIdentityUrn] = useState<any>(null);
    const [isAccessProvisioningEnabled, setIsAccessProvisioningEnabled] = useState<boolean>(true);

    const {
        data: subsData,
        loading: subsLoading,
        error: subsError,
    } = useGetDfSubscriptionQuery({ skip: !subscriptionUrn, variables: { urn: subscriptionUrn } });

    const {
        data: containerData,
        loading: containerLoading,
        error: containerError,
    } = useListContainersByDataProductQuery({
        skip: !productUrn, 
        variables: {
            urn: productUrn,
            input: {
                types: [EntityType.Container], 
                query: '',
            },
        }
    });

    useEffect(() => {
        if (!containerLoading && !containerError && containerData !== undefined) {
            const containers = getContainerInfo(containerData?.listContainersByDataProduct?.searchResults, platformInstanceName);
            setKafkaContainer(containers);
        }
    }, [containerData, containerLoading, containerError]);

    useEffect(() => {
        if ( !subsLoading && !subsError && subsData !== undefined){
            if (subsData?.dfSubscription?.hcdpIdentity?.urn != undefined) {
                setIdentityUrn(subsData?.dfSubscription?.hcdpIdentity?.urn)
            }
            setIsAccessProvisioningEnabled(subsData?.dfSubscription?.dfSubscriptionMVP?.
                dataProductModality?.platformInstance?.properties?.enableAccessProvisioning || false);
            setSubscriptionData(subsData);
        }
    },[subsData, subsLoading, subsError, subscriptionUrn])

    const customProperties = CustomData(subscriptionData, identityUrn, userDetails, platformName, prmId, accessRole);

    if (accessDetailsType === AccessDetailsType.INLINE) {
        return (
            <div className="AccessDetailsModal">
                {!isAccessProvisioningEnabled && <AccessInstructionsWithoutProvisioning />}
                {isAccessProvisioningEnabled && (
                    <>
                        <PlatformGeneralDetails
                            platformName={platformName}
                            platformInstanceName={platformInstanceName}
                        />
                        <CredentialDetails
                            platformName={platformName}
                            accessDetails={accessDetails || []}
                            customProperties={customProperties}
                        />
                        <ConnectionInformation
                            platformName={platformName}
                            platformInstanceName={platformInstanceName}
                            kafkaContainer={kafkaContainer}
                            columns={columns}
                        />
                    </>
                )}
            </div>
        );
    }

    return (
        <Modal
            title={title}
            visible={visible}
            closable
            className="AccessDetailsModal"
            okButtonProps={{ hidden: true }}
            cancelButtonProps={{ hidden: true }}
            onCancel={onClose}
            destroyOnClose
        >
            <div>
                <div>
                    <p className="all-content-heading">Subscription Name</p>
                    <p className="all-information">{subscriptionName}</p>
                    <br />
                    <p className="all-content-heading">Resource Group</p>
                    <p className="all-information">{resourceGroup}</p>
                    <br />
                    <p className="all-content-heading">Access Group</p>
                    <p className="all-information">{dataAccessGroupName}</p>
                    <br />
                    <p className="all-content-heading">Data Product</p>
                    <p className="all-information">
                        <ProductDetails name={productName} urn={productUrn} />
                    </p>
                    <br />
                    {!isAccessProvisioningEnabled && <AccessInstructionsWithoutProvisioning />}
                    {isAccessProvisioningEnabled && (
                        <>
                            <PlatformGeneralDetails platformName={platformName} platformInstanceName={platformInstanceName} />
                            <CredentialDetails
                                platformName={platformName}
                                accessDetails={accessDetails || []}
                                customProperties={customProperties}
                                additionalProps={additionalProps}
                            />
                            <ConnectionInformation
                                platformName={platformName}
                                platformInstanceName={platformInstanceName}
                                kafkaContainer={kafkaContainer}
                                columns={columns}
                            />
                        </>
                    )}
                </div>
            </div>
            <Row>
                <Button onClick={onClose} className="cancel-btn-new" size="large">
                    Cancel
                </Button>
            </Row>
        </Modal>
    );
};