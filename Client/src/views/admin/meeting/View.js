import { Box, Button, Flex, FormLabel, Grid, GridItem, Heading, Text, useDisclosure, Select, Textarea } from "@chakra-ui/react";
import Card from "components/card/Card";
import { HSeparator } from "components/separator/Separator";
import Spinner from "components/spinner/Spinner";
import moment from "moment";
import { useEffect, useState } from "react";
import { IoIosArrowBack } from "react-icons/io";
import { Link, useNavigate, useParams } from "react-router-dom";
import { HasAccess } from "../../../redux/accessUtils";
import { getApi, putApi } from "services/api";
import { formatContactSelectLabel, formatLeadSelectLabel } from "utils/leadListUrl";

const View = () => {

    const param = useParams()

    const [data, setData] = useState()
    const [outcomeStatus, setOutcomeStatus] = useState('scheduled')
    const [outcomeNotes, setOutcomeNotes] = useState('')
    const [savingOutcome, setSavingOutcome] = useState(false)
    const { isOpen, onOpen, onClose } = useDisclosure()
    const [edit, setEdit] = useState(false);
    const [deleteModel, setDelete] = useState(false);
    const user = JSON.parse(localStorage.getItem("user"))
    const size = "lg";
    const [isLoding, setIsLoding] = useState(false)
    const navigate = useNavigate()

    const fetchData = async () => {
        setIsLoding(true)
        let response = await getApi('api/meeting/view/', param.id)
        setData(response?.data);
        setOutcomeStatus(response?.data?.outcomeStatus || 'scheduled')
        setOutcomeNotes(response?.data?.outcomeNotes || '')
        setIsLoding(false)
    }
    useEffect(() => {
        fetchData()
    }, [])

    const saveOutcome = async () => {
        try {
            setSavingOutcome(true)
            const res = await putApi(`api/meeting/edit/${param.id}`, { outcomeStatus, outcomeNotes })
            if (res?.status === 200) {
                setData((prev) => ({ ...prev, outcomeStatus, outcomeNotes }))
            }
        } catch (e) {
            console.error(e)
        } finally {
            setSavingOutcome(false)
        }
    }

    const [contactAccess, leadAccess] = HasAccess(['Contacts','Lead'])

    return (
        <>

            {isLoding ?
                <Flex justifyContent={'center'} alignItems={'center'} width="100%" >
                    <Spinner />
                </Flex> : <>

                    <Grid templateColumns="repeat(4, 1fr)" gap={3}>

                        <GridItem colSpan={{ base: 4 }}>
                            <Card >
                                <Grid templateColumns={{ base: "1fr" }} gap={4}>
                                    <GridItem colSpan={2}>
                                        <Box>
                                            <Flex justifyContent={"space-between"}>
                                                <Heading size="md" mb={3}>
                                                    Meeting View page
                                                </Heading>
                                                <Button leftIcon={<IoIosArrowBack />} size='sm' variant="brand" onClick={() => navigate(-1)}>
                                                    Back
                                                </Button>
                                            </Flex>
                                            <HSeparator />
                                        </Box>

                                    </GridItem>
                                    <Grid templateColumns={'repeat(2, 1fr)'} gap={4}>
                                        <GridItem colSpan={{ base: 2, md: 1 }}>
                                            <Text fontSize="sm" fontWeight="bold" color={'blackAlpha.900'}> Agenda </Text>
                                            <Text>{data?.agenda ? data?.agenda : ' - '}</Text>
                                        </GridItem>
                                        <GridItem colSpan={{ base: 2, md: 1 }}>
                                            <Text fontSize="sm" fontWeight="bold" color={'blackAlpha.900'}> Created By </Text>
                                            <Text>{data?.createdByName ? data?.createdByName : ' - '}</Text>
                                        </GridItem>

                                        <GridItem colSpan={{ base: 2, md: 1 }}>
                                            <Text fontSize="sm" fontWeight="bold" color={'blackAlpha.900'}> DateTime </Text>
                                            <Text> {data?.dateTime ? moment(data?.dateTime).format('DD-MM-YYYY  h:mma ') : ' - '} [{data?.dateTime ? moment(data?.dateTime).toNow() : ' - '}]</Text>
                                        </GridItem>
                                        <GridItem colSpan={{ base: 2, md: 1 }}>
                                            <Text fontSize="sm" fontWeight="bold" color={'blackAlpha.900'}> Timestamp </Text>
                                            <Text> {data?.timestamp ? moment(data?.timestamp).format('DD-MM-YYYY  h:mma ') : ' - '} [{data?.timestamp ? moment(data?.timestamp).toNow() : ' - '}]</Text>
                                        </GridItem>
                                        <GridItem colSpan={{ base: 2, md: 1 }}>
                                            <Text fontSize="sm" fontWeight="bold" color={'blackAlpha.900'}> Location </Text>
                                            <Text>{data?.location ? data?.location : ' - '}</Text>
                                        </GridItem>
                                        <GridItem colSpan={{ base: 2, md: 1 }}>
                                            <Text fontSize="sm" fontWeight="bold" color={'blackAlpha.900'}>  Notes </Text>
                                            <Text>{data?.notes ? data?.notes : ' - '}</Text>
                                        </GridItem>
                                        <GridItem colSpan={{ base: 2, md: 1 }}>
                                            <Text fontSize="sm" fontWeight="bold" color={'blackAlpha.900'}> Attendes </Text>
                                            {data?.related === 'contact' && contactAccess?.view ? data?.attendes && data?.attendes.map((item) => {
                                                return (
                                                    <Link to={`/contactView/${item._id}`}>
                                                        <Text color='brand.600' sx={{ '&:hover': { color: 'blue.500', textDecoration: 'underline' } }}>{formatContactSelectLabel(item)}</Text>
                                                    </Link>
                                                )
                                            }) : data?.related === 'lead' && leadAccess?.view ? data?.attendesLead && data?.attendesLead.map((item) => {
                                                return (
                                                    <Link to={`/leadView/${item._id}`}>
                                                        <Text color='brand.600' sx={{ '&:hover': { color: 'blue.500', textDecoration: 'underline' } }}>{formatLeadSelectLabel(item)}</Text>
                                                    </Link>
                                                )
                                            }) : data?.related === 'contact' ? data?.attendes && data?.attendes.map((item) => {
                                                return (
                                                    <Text color='blackAlpha.900' >{formatContactSelectLabel(item)}</Text>
                                                )
                                            }) : data?.related === 'lead' ? data?.attendesLead && data?.attendesLead.map((item) => {
                                                return (
                                                    <Text color='blackAlpha.900' >{formatLeadSelectLabel(item)}</Text>
                                                )
                                            }) : '-'}
                                        </GridItem>
                                    </Grid>
                                </Grid>
                            </Card>
                        </GridItem>

                        <GridItem colSpan={{ base: 4 }}>
                            <Card p={4}>
                                <Heading size="sm" mb={3}>Meeting outcome</Heading>
                                <Text fontSize="sm" color="gray.600" mb={3}>
                                    Record the result of this meeting for your pipeline and reporting.
                                </Text>
                                <FormLabel fontSize="sm">Outcome status</FormLabel>
                                <Select
                                    size="sm"
                                    mb={3}
                                    value={outcomeStatus}
                                    onChange={(e) => setOutcomeStatus(e.target.value)}
                                >
                                    <option value="scheduled">Scheduled</option>
                                    <option value="pending">Pending</option>
                                    <option value="completed">Completed</option>
                                    <option value="cancelled">Cancelled</option>
                                    <option value="no_show">No show</option>
                                    <option value="reschedule">Reschedule</option>
                                </Select>
                                <FormLabel fontSize="sm">Outcome notes</FormLabel>
                                <Textarea
                                    size="sm"
                                    mb={3}
                                    rows={4}
                                    value={outcomeNotes}
                                    onChange={(e) => setOutcomeNotes(e.target.value)}
                                    placeholder="Decisions, objections, next steps…"
                                />
                                <Button size="sm" variant="brand" onClick={saveOutcome} isLoading={savingOutcome}>Save outcome</Button>
                            </Card>
                        </GridItem>

                    </Grid>


                </>}

        </>
    );
};

export default View;
